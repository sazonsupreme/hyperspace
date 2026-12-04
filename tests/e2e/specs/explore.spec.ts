import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

/**
 * The example query workbench, built from modules: suggested prompts,
 * dashboard filters as a query builder, model filters, a query statement, a
 * stat row, a chart card and data tables. The whole question is in the
 * address, and the mock insights system does the counting.
 */
const MOCKS = process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`
const CONTROL = { 'x-hs-control': process.env.HS_MOCKS_CONTROL_KEY ?? 'local-control-only' }

const stat = (page: Page, label: string) =>
  page
    .locator('[data-module="stat-card"]')
    .filter({ has: page.getByText(label, { exact: true }) })
    .getByTestId('stat-value')
const number = async (page: Page, label: string) => Number((await stat(page, label).textContent())!.replaceAll(',', ''))
const model = (page: Page, key: string) => page.locator(`[data-model="${key}"]`)

test.describe('the Data visualization view', () => {
  test.afterEach(async ({ request }) => {
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
  })

  test('answers the plain question, and is accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.locator('[data-nav="explore"]').click()
    await expect(page).toHaveURL(/\/app\/explore$/)
    await expect(page.getByRole('heading', { name: 'Data visualization', level: 1 })).toBeVisible()
    const scanned = await number(page, 'Rows scanned')
    expect(scanned).toBeGreaterThan(5000)
    expect(await number(page, 'Rows matched')).toBe(scanned)
    await expect(page.getByTestId('statement')).toContainText('SELECT events.type AS type, COUNT(*) AS events')
    await expect(page.getByTestId('statement')).not.toContainText('JOIN members')
    await expect(page.getByRole('table', { name: 'Events by event type' }).first().getByRole('row')).toHaveCount(7)
    await expect(page.getByRole('table', { name: 'Sample of matching rows' }).getByRole('row')).toHaveCount(9)
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
  })

  test('forms a question from choices, and keeps all of it in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/explore')
    await page.getByRole('navigation', { name: 'Count' }).getByRole('link', { name: 'Members', exact: true }).click()
    await page.getByRole('navigation', { name: 'Split by' }).getByRole('link', { name: 'Region' }).click()
    await page.getByRole('navigation', { name: 'Period' }).getByRole('link', { name: '14 days' }).click()
    await expect(page).toHaveURL(/count=members/)
    await expect(page).toHaveURL(/by=region/)
    await expect(page).toHaveURL(/days=14/)
    const text = page.getByTestId('statement')
    await expect(text).toContainText('SELECT members.region AS region, COUNT(DISTINCT member_id) AS members')
    await expect(text).toContainText('JOIN members')
    await expect(text).toContainText("INTERVAL '14 days'")
    await expect(page.locator('[data-module="bar-chart-card"]')).toContainText('Members by region')

    await page.getByRole('navigation', { name: 'Split by' }).getByRole('link', { name: 'Day' }).click()
    await expect(page.locator('[data-module="line-chart-card"]')).toContainText('Members by day')
    await expect(page.locator('[data-module="bar-chart-card"]')).toHaveCount(0)
  })

  test('puts models to work as filters, one at a time and together', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/explore')
    const all = await number(page, 'Rows matched')
    const everyone = await number(page, 'Members matched')

    await model(page, 'at-risk').getByRole('link', { name: '40+' }).click()
    await expect(page).toHaveURL(/models=at-risk(:|%3A)40/)
    await expect(model(page, 'at-risk').getByRole('link', { name: '40+' })).toHaveAttribute('aria-current', 'true')
    await expect(page.getByTestId('statement')).toContainText("score(members, 'at-risk') >= 40")
    const risky = await number(page, 'Rows matched')
    expect(risky).toBeLessThan(all)
    expect(await number(page, 'Members matched')).toBeLessThan(everyone)

    await model(page, 'deal-seeker').getByRole('link', { name: '40+' }).click()
    await expect(page.getByTestId('statement')).toContainText("score(members, 'deal-seeker') >= 40")
    await expect(page.getByTestId('statement')).toContainText("score(members, 'at-risk') >= 40")
    expect(await number(page, 'Rows matched')).toBeLessThanOrEqual(risky)
    expect(await number(page, 'Rows matched')).toBeGreaterThan(0)
    await expectAccessible(page)

    await model(page, 'at-risk').getByRole('link', { name: 'Off' }).click()
    await expect(page.getByTestId('statement')).not.toContainText('at-risk')
    await expect(page.getByTestId('statement')).toContainText('deal-seeker')
  })

  test('starts from a suggested question', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/explore?by=channel&days=7')
    await page.getByRole('link', { name: 'Where do deal seekers who prefer mobile live?' }).click()
    await expect(page).toHaveURL(/count=members/)
    await expect(page).toHaveURL(/by=region/)
    await expect(page).not.toHaveURL(/days=7/)
    await expect(model(page, 'prefers-mobile')).toHaveAttribute('data-on', 'true')
    await expect(model(page, 'deal-seeker')).toHaveAttribute('data-on', 'true')
    await expect(model(page, 'at-risk')).not.toHaveAttribute('data-on', 'true')
  })

  test('says so when nothing matches, and when the insights system is down', async ({ page, request }) => {
    await signIn(page, 'editor')
    await page.goto('/app/explore?segment=dormant')
    await expect(stat(page, 'Rows matched')).toHaveText('0')
    await expect(page.getByTestId('no-results')).toBeVisible()
    await expectAccessible(page)
    await page.getByRole('link', { name: 'Clear search and filter' }).click()
    await expect(page).toHaveURL(/\/app\/explore$/)

    await request.put(`${MOCKS}/control/modes/audience`, { headers: CONTROL, data: { mode: 'down' } })
    await page.goto('/app/explore')
    await expect(page.getByTestId('table-error')).toContainText('The data is not answering')
  })
})
