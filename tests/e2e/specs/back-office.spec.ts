import { expect, test } from '@playwright/test'
import { emailOf, signIn } from './helpers'

/**
 * The back office is Payload's stock admin at /admin. It is for admins: the
 * app's own roles never see it, and its stylesheet never reaches the app.
 */
test.describe('the back office', () => {
  test('an admin opens it from the sidebar and sees the users', async ({ page }) => {
    await signIn(page, 'admin')
    await page.locator('[data-nav="back-office"]').click()
    await expect(page).toHaveURL(/\/admin/)
    await page.goto('/admin/collections/users')
    await expect(page.getByText(emailOf('viewer', 2), { exact: true })).toBeVisible()
  })

  test('an editor who goes to its address is not let in', async ({ page }) => {
    await signIn(page, 'editor')
    await page.goto('/admin/collections/users')
    await expect(page.getByText(emailOf('viewer', 2), { exact: true })).toHaveCount(0)
    await expect(page.getByText(/unauthorized|not allowed|log ?in/i).first()).toBeVisible()
  })

  test("the app's stylesheet stays out of the back office, and the back office's out of the app", async ({ page }) => {
    await signIn(page, 'admin')
    const marker = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--hs-ui').trim())
    expect(await marker()).toBe('1')
    await page.goto('/admin')
    expect(await marker()).toBe('')
  })
})
