import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, signIn } from './helpers'

/**
 * The component examples: the smallest correct use of each component the
 * sample screens do not use. Each is opened, checked for accessibility while
 * open, and closed, so the examples stay safe to copy.
 */
const example = (page: Page, id: string) => page.locator(`[data-example="${id}"]`)

test.describe('the component examples', () => {
  test('open by their address, not from the sidebar, and are accessible in light and in dark', async ({ page }) => {
    await signIn(page, 'viewer')
    await expect(page.locator('[data-nav="examples"]')).toHaveCount(0)
    await page.goto('/app/examples')
    await expect(page.getByRole('heading', { name: 'Component examples', level: 1 })).toBeVisible()
    await expect(page.locator('[data-example]')).toHaveCount(9)
    await expectAccessible(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectAccessible(page)
  })

  test('a dialog opens, is accessible, and closes', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/examples')
    await example(page, 'dialog').getByRole('button', { name: 'Open dialog' }).click()
    const dialog = page.getByRole('dialog', { name: 'About these numbers' })
    await expect(dialog).toBeVisible()
    await expectAccessible(page)
    await dialog.getByRole('button', { name: 'Close' }).first().click()
    await expect(dialog).toHaveCount(0)
  })

  test('a confirm dialog can be backed out of, and runs its action when confirmed', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/examples')
    const open = example(page, 'confirm-dialog').getByRole('button', { name: 'Remove member' })
    await open.click()
    const question = page.getByRole('alertdialog', { name: 'Remove this member?' })
    await expect(question).toBeVisible()
    await expectAccessible(page)
    await question.getByRole('button', { name: 'Keep' }).click()
    await expect(question).toHaveCount(0)

    await open.click()
    await question.getByRole('button', { name: 'Remove' }).click()
    await expect(question).toHaveCount(0)
    await expect(page.getByText('Nothing was removed: this is an example')).toBeVisible()
  })

  test('a sheet and a popover open, are accessible, and close', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/examples')
    await example(page, 'sheet').getByRole('button', { name: 'Open panel' }).click()
    const sheet = page.getByRole('dialog', { name: 'Member details' })
    await expect(sheet).toBeVisible()
    await expectAccessible(page)
    await sheet.getByRole('button', { name: 'Done' }).click()
    await expect(sheet).toHaveCount(0)

    await example(page, 'popover').getByRole('button', { name: 'How is this worked out?' }).click()
    await expect(page.getByText('From 0 to 100. Higher means the member does more, more often.')).toBeVisible()
    await expectAccessible(page)
    await page.keyboard.press('Escape')
    await expect(page.getByText('From 0 to 100. Higher means the member does more, more often.')).toHaveCount(0)
  })

  test('a tooltip names its button, tabs switch, an accordion opens, and a select chooses', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/app/examples')
    await example(page, 'tooltip').getByRole('button', { name: 'What engagement means' }).hover()
    await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText('What engagement means')
    await expectAccessible(page)
    await page.keyboard.press('Escape')

    await example(page, 'hover-card').getByRole('link', { name: 'Avery Lantern' }).hover()
    await expect(page.getByText('Active member, North region.')).toBeVisible()
    await expectAccessible(page)
    await page.mouse.move(0, 0)

    await example(page, 'tabs').getByRole('tab', { name: 'History' }).click()
    await expect(page.getByText('What happened to the record goes here.')).toBeVisible()
    await expect(page.getByText('The summary of the record goes here.')).toBeHidden()

    await example(page, 'accordion').getByRole('button', { name: 'What is a signal?' }).click()
    await expect(page.getByText('Something worked out about a member, with a strength from 0 to 100.')).toBeVisible()
    await expectAccessible(page)

    const select = page.getByRole('combobox', { name: 'Period' })
    await expect(select).toContainText('Last 30 days')
    await select.click()
    await expectAccessible(page)
    await page.getByRole('option', { name: 'Last 7 days' }).click()
    await expect(select).toContainText('Last 7 days')
  })
})
