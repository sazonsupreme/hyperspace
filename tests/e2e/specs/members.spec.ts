import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

/**
 * The example audience list and the member profile, built from modules: table
 * toolbar with a view switch, data table with row selection, bulk action bar,
 * row actions, card grid, pagination bar with rows per page, record header,
 * insight toggles, ranked list and description list.
 */
const MOCKS = process.env.HS_MOCKS_URL ?? `http://127.0.0.1:${process.env.HS_MOCKS_PORT ?? '4010'}`
const CONTROL = { 'x-hs-control': process.env.HS_MOCKS_CONTROL_KEY ?? 'local-control-only' }

const rows = (page: Page) => page.locator('[data-row]')

test.describe('the Members list', () => {
  test.afterEach(async ({ request }) => {
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
  })

  test('shows the first page of the audience, and is accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.locator('[data-nav="members"]').click()
    await expect(page).toHaveURL(/\/app\/members$/)
    await expect(page.getByRole('heading', { name: 'Members' })).toBeVisible()
    await expect(rows(page)).toHaveCount(10)
    await expect(page.getByTestId('list-summary')).toHaveText('48 of 48 members')
    await expect(page.getByTestId('pagination-summary')).toHaveText('Showing 1 to 10 of 48 members')
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
  })

  test('filters by segment, searches, and shows more rows on a page', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/members')
    await page.getByRole('navigation', { name: 'Filter by segment' }).getByRole('link', { name: 'Dormant' }).click()
    await expect(page).toHaveURL(/segment=dormant/)
    await expect(page.getByTestId('list-summary')).toHaveText('8 of 48 members')
    await expect(page.locator('[data-tone="negative"]')).toHaveCount(8)

    await page.goto('/app/members')
    await page.getByLabel('Search members').fill('lantern')
    await page.getByLabel('Search members').press('Enter')
    await expect(page).toHaveURL(/q=lantern/)
    for (const row of await rows(page).all()) await expect(row).toContainText('Lantern')

    await page.goto('/app/members')
    await page.getByTestId('page-sizes').getByRole('link', { name: '25', exact: true }).click()
    await expect(page).toHaveURL(/size=25/)
    await expect(rows(page)).toHaveCount(25)
    await expect(page.getByTestId('pagination-summary')).toHaveText('Showing 1 to 25 of 48 members')
  })

  test('switches to cards and back, keeping the view in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/members')
    await page.getByRole('navigation', { name: 'View' }).getByRole('link', { name: 'Cards' }).click()
    await expect(page).toHaveURL(/view=cards/)
    await expect(page.locator('[data-module="card-grid"]')).toBeVisible()
    await expect(page.locator('[data-module="data-table"]')).toHaveCount(0)
    await expect(rows(page)).toHaveCount(10)
    await expectAccessible(page)
    await page.getByRole('navigation', { name: 'View' }).getByRole('link', { name: 'Table' }).click()
    await expect(page.locator('[data-module="data-table"]')).toBeVisible()
  })

  test('ticks rows, acts on them together, and confirms with a toast', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await signIn(page, 'editor')
    await page.goto('/app/members')
    await expect(page.getByTestId('selected-count')).toHaveCount(0)
    await rows(page).nth(0).getByRole('checkbox').click()
    await rows(page).nth(1).getByRole('checkbox').click()
    await expect(page.getByTestId('selected-count')).toHaveText('2 members selected')
    await expectAccessible(page)

    await page.getByRole('button', { name: 'Copy email addresses' }).click()
    await expect(page.getByText('Copied 2 email addresses')).toBeVisible()
    expect((await page.evaluate(() => navigator.clipboard.readText())).split('\n')).toHaveLength(2)
    await expectAccessible(page)

    await page.getByRole('checkbox', { name: 'Select every row on this page' }).click()
    await expect(page.getByTestId('selected-count')).toHaveText('10 members selected')
    // The ticks are kept on the way to the next page.
    await page.getByRole('link', { name: 'Next' }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect(page.getByTestId('selected-count')).toHaveText('10 members selected')
    await page.getByRole('button', { name: 'Clear' }).click()
    await expect(page.getByTestId('selected-count')).toHaveCount(0)
  })

  test('opens a member from the row menu', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/members')
    const name = (await rows(page).nth(0).getByRole('link').first().textContent())!
    await page.getByRole('button', { name: `Actions for ${name}` }).click()
    await expectAccessible(page)
    await page.getByRole('menuitem', { name: 'Open profile' }).click()
    await expect(page).toHaveURL(/\/app\/members\/member-\d{4}-SYNTHETIC$/)
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
  })

  test('says so when the audience is down, and recovers when it is back', async ({ page, request }) => {
    await signIn(page, 'editor')
    await request.put(`${MOCKS}/control/modes/audience`, { headers: CONTROL, data: { mode: 'down' } })
    await page.goto('/app/members')
    await expect(page.getByTestId('table-error')).toContainText('The audience is not answering')
    await request.post(`${MOCKS}/control/reset`, { headers: CONTROL })
    await page.getByRole('link', { name: 'Try again' }).click()
    await expect(rows(page)).toHaveCount(10)
  })
})

test.describe('a member profile', () => {
  test('shows what is known about the member, and is accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.goto('/app/members/member-0001-SYNTHETIC')
    await expect(page.getByRole('heading', { name: 'Avery Lantern', level: 1 })).toBeVisible()
    await expect(page.locator('[data-module="record-header"]')).toContainText('member-0001-SYNTHETIC')
    await expect(page.locator('[data-module="stat-card"]')).toHaveCount(4)
    await expect(page.locator('[data-module="ranked-list"] [data-rank]')).toHaveCount(5)
    await expect(page.locator('[data-module="description-list"]')).toContainText('Main channel')
    await expect(page.locator('[data-module="tag-list"]')).toBeVisible()
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
    await page.getByRole('link', { name: 'All members' }).click()
    await expect(page).toHaveURL(/\/app\/members$/)
  })

  test('switches a part off, and keeps what is off in the address', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/members/member-0001-SYNTHETIC')
    await page.getByRole('switch', { name: 'Details' }).click()
    await expect(page).toHaveURL(/hide=details/)
    await expect(page.getByTestId('member-details')).toHaveCount(0)
    await expect(page.getByTestId('member-interests')).toBeVisible()
    await page.goto('/app/members/member-0001-SYNTHETIC?hide=numbers,signals')
    await expect(page.locator('[data-module="stat-card"]')).toHaveCount(0)
    await expect(page.locator('[data-module="ranked-list"]')).toHaveCount(0)
    await expect(page.getByTestId('member-details')).toBeVisible()
  })

  test('is not found for an ID nobody has', async ({ page }) => {
    await signIn(page, 'editor')
    const response = await page.goto('/app/members/member-9999-SYNTHETIC')
    expect(response?.status()).toBe(404)
  })
})
