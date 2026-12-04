import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

/**
 * The example dashboard, built from modules: dashboard filters, insight
 * toggles, a stat row, chart cards and a ranked list. The audience comes from
 * the mock insights system, so the tests can also empty it or take it down.
 */
const MOCKS = process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`
const CONTROL = { 'x-hs-control': process.env.HS_MOCKS_CONTROL_KEY ?? 'local-control-only' }

const stat = (page: Page, label: string) =>
  page
    .locator('[data-module="stat-card"]')
    .filter({ has: page.getByText(label, { exact: true }) })
    .getByTestId('stat-value')
const module = (page: Page, name: string) => page.locator(`[data-module="${name}"]`)

test.describe('the Insights dashboard', () => {
  test.afterEach(async ({ request }) => {
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
  })

  test('shows the whole audience, and is accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.locator('[data-nav="insights"]').click()
    await expect(page).toHaveURL(/\/app\/insights$/)
    await expect(page.getByRole('heading', { name: 'Audience insights' })).toBeVisible()
    await expect(stat(page, 'Members')).toHaveText('48')
    await expect(module(page, 'bar-chart-card')).toHaveCount(2)
    await expect(module(page, 'line-chart-card')).toHaveCount(1)
    await expect(module(page, 'ranked-list').locator('[data-rank]')).toHaveCount(5)
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
  })

  test('gives every chart its numbers as a table too', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/insights')
    const table = page.getByRole('table', { name: 'Members by segment' })
    await expect(table.getByRole('row')).toHaveCount(5)
    await expect(table.getByRole('row', { name: /Active/ })).toContainText('24')
  })

  test('narrows to one segment and breaks the numbers down another way, in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/insights')
    await page.getByRole('navigation', { name: 'Segment' }).getByRole('link', { name: 'Active' }).click()
    await expect(page).toHaveURL(/segment=active/)
    await expect(stat(page, 'Members')).toHaveText('24')
    await expect(page.getByText('50% of the audience')).toBeVisible()

    await page.getByRole('navigation', { name: 'Break down by' }).getByRole('link', { name: 'Region' }).click()
    await expect(page).toHaveURL(/segment=active/)
    await expect(page).toHaveURL(/by=region/)
    await expect(page.getByRole('table', { name: 'Members by region' })).toBeAttached()
    await expect(page.getByRole('navigation', { name: 'Break down by' }).getByRole('link', { name: 'Region' })).toHaveAttribute('aria-current', 'true')
  })

  test('switches an insight off and on, and keeps what is off in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/insights')
    const signals = page.getByRole('switch', { name: 'Signals' })
    await expect(signals).toBeChecked()
    await signals.click()
    await expect(page).toHaveURL(/hide=signals/)
    await expect(module(page, 'ranked-list')).toHaveCount(0)
    await expect(signals).not.toBeChecked()

    await page.reload()
    await expect(module(page, 'ranked-list')).toHaveCount(0)
    await page.getByRole('switch', { name: 'Signals' }).click()
    await expect(page).not.toHaveURL(/hide=/)
    await expect(module(page, 'ranked-list')).toHaveCount(1)
  })

  test('says so when every insight is off', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/insights?hide=numbers,size,engagement,joined,signals')
    await expect(page.getByTestId('all-hidden')).toContainText('Every insight is switched off')
    await expect(module(page, 'stat-card')).toHaveCount(0)
    await expectAccessible(page)
  })

  test('says so when the audience is down or empty, and Home still opens', async ({ page, request }) => {
    await signIn(page, 'editor')
    await request.put(`${MOCKS}/control/modes/audience`, { headers: CONTROL, data: { mode: 'down' } })
    await page.goto('/app/insights')
    await expect(page.getByTestId('table-error')).toContainText('The audience is not answering')
    await page.goto('/app')
    await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
    await expect(page.locator('[data-module="stat-card"]')).toHaveCount(0)
    await expect(page.getByTestId('reachable')).toBeVisible()

    await request.put(`${MOCKS}/control/modes/audience`, { headers: CONTROL, data: { mode: 'empty' } })
    await page.goto('/app/insights')
    await expect(page.getByTestId('table-empty')).toContainText('No members yet')
  })
})
