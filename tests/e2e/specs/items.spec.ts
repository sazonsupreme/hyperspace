import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

/**
 * The example list page, built from modules: page header, table toolbar, data
 * table, status badges, pagination bar and the table's empty and error states.
 * The catalog comes from the mock partner, so the tests can also make it empty
 * or take it down, through the mocks' control endpoint.
 */
const MOCKS = process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`
const CONTROL = { 'x-hs-control': process.env.HS_MOCKS_CONTROL_KEY ?? 'local-control-only' }

const rows = (page: Page) => page.locator('[data-row]')

test.describe('the Items list', () => {
  test.afterEach(async ({ request }) => {
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
  })

  test('shows the first page of the catalog, by name, and is accessible', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.locator('[data-nav="items"]').click()
    await expect(page).toHaveURL(/\/app\/items$/)
    await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible()
    await expect(rows(page)).toHaveCount(5)
    await expect(rows(page).first()).toContainText('Alpha item')
    await expect(page.getByTestId('list-summary')).toHaveText('6 of 6 items')
    await expect(page.getByTestId('pagination-summary')).toHaveText('Showing 1 to 5 of 6 items')
    await expect(page.getByText('Your role can read items and cannot change them.')).toBeVisible()
    await expectAccessible(page)
  })

  test('pages through the list, and never shows a page that does not exist', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/items')
    await page.getByRole('link', { name: 'Next' }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect(rows(page)).toHaveCount(1)
    await expect(page.getByTestId('pagination-summary')).toHaveText('Showing 6 to 6 of 6 items')
    await page.goto('/app/items?page=99')
    await expect(rows(page)).toHaveCount(1)
    await page.getByRole('link', { name: 'Previous' }).click()
    await expect(rows(page)).toHaveCount(5)
  })

  test('searches and filters, and says so when nothing matches', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/items')
    await page.getByLabel('Search items').fill('bravo')
    await page.getByLabel('Search items').press('Enter')
    await expect(rows(page)).toHaveCount(1)
    await expect(page.getByTestId('list-summary')).toHaveText('1 of 6 items')

    await page.getByRole('navigation', { name: 'Filter by status' }).getByRole('link', { name: 'Retired' }).click()
    await expect(page).toHaveURL(/q=bravo/)
    await expect(page).toHaveURL(/status=retired/)
    await expect(page.getByTestId('no-results')).toBeVisible()
    await expectAccessible(page)

    await page.getByRole('link', { name: 'Clear search and filter' }).click()
    await expect(rows(page)).toHaveCount(5)
  })

  test('shows more rows on a page when asked, and keeps the choice in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/items')
    const sizes = page.getByTestId('page-sizes')
    await expect(sizes.getByRole('link', { name: '5', exact: true })).toHaveAttribute('aria-current', 'true')
    await sizes.getByRole('link', { name: '10', exact: true }).click()
    await expect(page).toHaveURL(/size=10/)
    await expect(rows(page)).toHaveCount(6)
    await expect(page.getByTestId('pagination-summary')).toHaveText('Showing 1 to 6 of 6 items')
    await expectAccessible(page)
  })

  test('filters by status and keeps the filter in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/items?status=draft')
    await expect(rows(page)).toHaveCount(2)
    await expect(page.locator('[data-tone="neutral"]')).toHaveCount(2)
    await expect(page.getByRole('navigation', { name: 'Filter by status' }).getByRole('link', { name: 'Draft' })).toHaveAttribute('aria-current', 'true')
  })

  test('sorts from a column heading', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/items')
    const name = page.getByRole('columnheader', { name: /^Name/ })
    await expect(name).toHaveAttribute('aria-sort', 'ascending')
    await name.getByRole('link').click()
    await expect(page).toHaveURL(/dir=desc/)
    await expect(name).toHaveAttribute('aria-sort', 'descending')
    await expect(rows(page).first()).toContainText('Foxtrot item')
  })

  test('says so when the partner is down, and recovers when it is back', async ({ page, request }) => {
    await signIn(page, 'editor')
    await request.put(`${MOCKS}/control/modes/catalog`, { headers: CONTROL, data: { mode: 'down' } })
    await page.goto('/app/items')
    await expect(page.getByTestId('table-error')).toContainText('The catalog is not answering')
    await expectAccessible(page)
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
    await page.getByRole('link', { name: 'Try again' }).click()
    await expect(rows(page)).toHaveCount(5)
  })

  test('says so when the catalog is empty', async ({ page, request }) => {
    await signIn(page, 'editor')
    await request.put(`${MOCKS}/control/modes/catalog`, { headers: CONTROL, data: { mode: 'empty' } })
    await page.goto('/app/items')
    await expect(page.getByTestId('table-empty')).toContainText('No items yet')
  })
})
