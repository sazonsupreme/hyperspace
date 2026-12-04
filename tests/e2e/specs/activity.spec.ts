import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

/**
 * The example activity view, built from modules: dashboard filters, insight
 * toggles, a stat row, chart cards, an activity feed and a pagination bar.
 * The events are counted by the mock insights system; the page asks it
 * questions and never holds more than one page of rows.
 */
const MOCKS = process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`
const CONTROL = { 'x-hs-control': process.env.HS_MOCKS_CONTROL_KEY ?? 'local-control-only' }

const stat = (page: Page, label: string) =>
  page
    .locator('[data-module="stat-card"]')
    .filter({ has: page.getByText(label, { exact: true }) })
    .getByTestId('stat-value')
const number = async (page: Page, label: string) => Number((await stat(page, label).textContent())!.replaceAll(',', ''))
const feed = (page: Page) => page.locator('[data-module="activity-feed"] [data-row]')

test.describe('the Activity view', () => {
  test.afterEach(async ({ request }) => {
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
  })

  test('shows a month of activity, and is accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.locator('[data-nav="activity"]').click()
    await expect(page).toHaveURL(/\/app\/activity$/)
    await expect(page.getByRole('heading', { name: 'Activity', level: 1 })).toBeVisible()
    expect(await number(page, 'Events')).toBeGreaterThan(5000)
    await expect(page.getByRole('table', { name: 'Events by day' }).getByRole('row')).toHaveCount(31)
    await expect(page.getByRole('table', { name: 'Events by kind' }).getByRole('row')).toHaveCount(7)
    await expect(feed(page)).toHaveCount(12)
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
  })

  test('narrows the period and the segment, in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/activity')
    const month = await number(page, 'Events')
    await page.getByRole('navigation', { name: 'Period' }).getByRole('link', { name: '7 days' }).click()
    await expect(page).toHaveURL(/days=7/)
    await expect(page.getByRole('table', { name: 'Events by day' }).getByRole('row')).toHaveCount(8)
    expect(await number(page, 'Events')).toBeLessThan(month)

    await page.getByRole('navigation', { name: 'Segment' }).getByRole('link', { name: 'New' }).click()
    await expect(page).toHaveURL(/days=7/)
    await expect(page).toHaveURL(/segment=new/)
    expect(await number(page, 'Active members')).toBeLessThanOrEqual(8)
  })

  test('switches a kind of event off, and says so when all are off', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/activity')
    const all = await number(page, 'Events')
    await page.getByRole('switch', { name: 'Views' }).click()
    await expect(page).toHaveURL(/off=view/)
    await expect(page.getByRole('table', { name: 'Events by kind' }).getByRole('row')).toHaveCount(6)
    expect(await number(page, 'Events')).toBeLessThan(all)

    await page.goto('/app/activity?off=visit,view,search,save,share,message-open')
    await expect(page.getByTestId('all-hidden')).toContainText('Every kind of event is switched off')
    await expectAccessible(page)
  })

  test('pages through the feed, and opens a member from it', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/activity?days=7&segment=new')
    const first = await feed(page).first().getAttribute('data-row')
    await page.getByRole('link', { name: 'Next' }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect(feed(page).first()).not.toHaveAttribute('data-row', first!)
    await feed(page).first().getByRole('link').click()
    await expect(page).toHaveURL(/\/app\/members\/member-\d{4}-SYNTHETIC$/)
  })

  test('says so when the insights system is down or has nothing', async ({ page, request }) => {
    await signIn(page, 'editor')
    await request.put(`${MOCKS}/control/modes/audience`, { headers: CONTROL, data: { mode: 'down' } })
    await page.goto('/app/activity')
    await expect(page.getByTestId('table-error')).toContainText('The audience is not answering')
    await request.put(`${MOCKS}/control/modes/audience`, { headers: CONTROL, data: { mode: 'empty' } })
    await page.goto('/app/activity')
    await expect(page.getByTestId('table-empty')).toContainText('No activity yet')
  })
})
