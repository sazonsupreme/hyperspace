import { expect, test } from '@playwright/test'
import { expectAccessible, formError, navIds, signIn, submitSignIn, emailOf } from './helpers'

test.describe('signing in', () => {
  test('a stranger is sent to the sign-in page, which is accessible', async ({ page }) => {
    await page.goto('/app')
    await expect(page).toHaveURL(/\/app\/sign-in$/)
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    await expectAccessible(page)
  })

  test('a wrong password and an unknown address get the same answer', async ({ page }) => {
    await submitSignIn(page, emailOf('editor'), 'not-the-password')
    const wrongPassword = await formError(page).innerText()
    await expectAccessible(page)
    await submitSignIn(page, 'nobody@example.test', 'not-the-password')
    expect(await formError(page).innerText()).toBe(wrongPassword)
    await expect(page).toHaveURL(/\/app\/sign-in$/)
  })

  test('a seeded user signs in, lands on Home, and can sign out', async ({ page }) => {
    await signIn(page, 'editor')
    await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible()
    await expect(page.getByTestId('account-role')).toHaveText('Editor')
    await expectAccessible(page)
    await page.getByRole('button', { name: 'Account menu' }).click()
    await expectAccessible(page)
    await page.getByRole('menuitem', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/\/app\/sign-in$/)
    await page.goto('/app')
    await expect(page).toHaveURL(/\/app\/sign-in$/)
  })
})

test.describe('what each role sees', () => {
  test('an editor sees the insights screens, not settings or the back office', async ({ page }) => {
    await signIn(page, 'editor')
    expect(await navIds(page)).toEqual(['home', 'insights', 'members', 'activity', 'explore'])
  })

  test('a viewer sees the same screens, to read', async ({ page }) => {
    await signIn(page, 'viewer')
    expect(await navIds(page)).toEqual(['home', 'insights', 'members', 'activity', 'explore'])
  })

  test('an admin sees everything, and the link to the back office', async ({ page }) => {
    await signIn(page, 'admin')
    expect(await navIds(page)).toEqual(['home', 'insights', 'members', 'activity', 'explore', 'preferences', 'back-office'])
  })
})

test.describe('screens', () => {
  test('a screen with no page yet says so, and says what the role will be able to do', async ({ page }) => {
    await signIn(page, 'admin')
    await page.locator('[data-nav="preferences"]').click()
    await expect(page).toHaveURL(/\/app\/settings$/)
    await expect(page.getByTestId('not-built-yet')).toContainText('Your role will be able to work in it.')
    await expectAccessible(page)
  })

  test('a screen the role may not see shows the permission-denied state, even by its address', async ({ page }) => {
    await signIn(page, 'viewer')
    await page.goto('/app/settings')
    await expect(page.getByTestId('permission-denied')).toContainText("You don't have access to Preferences")
    await expectAccessible(page)
  })

  test('a screen with no place in the sidebar still opens by its address', async ({ page }) => {
    await signIn(page, 'viewer')
    await expect(page.locator('[data-nav="items"]')).toHaveCount(0)
    await page.goto('/app/items')
    await expect(page.getByRole('heading', { name: 'Items' })).toBeVisible()
  })

  test('an address that is no screen is not found', async ({ page }) => {
    await signIn(page, 'admin')
    const response = await page.goto('/app/nowhere')
    expect(response?.status()).toBe(404)
    await expect(page.getByText('No such page')).toBeVisible()
  })

  test('every registry route lands on itself', async ({ page }) => {
    await signIn(page, 'admin')
    for (const id of ['insights', 'members', 'activity', 'explore', 'preferences']) {
      await page.goto('/app')
      const link = page.locator(`[data-nav="${id}"]`)
      const href = await link.getAttribute('href')
      await link.click()
      await expect(page).toHaveURL(new RegExp(`${href}$`))
    }
  })
})

test.describe('the demo shortcut', () => {
  test('switches to another seeded user without typing a password', async ({ page }) => {
    await signIn(page, 'editor')
    await page.getByRole('button', { name: 'Account menu' }).click()
    await page.getByRole('menuitem', { name: 'Switch user' }).click()
    await page.getByRole('menuitem', { name: /Reviewer 1/ }).click()
    await expect(page.getByTestId('signed-in-as')).toContainText('Reviewer 1')
    await expect(page.getByTestId('account-role')).toHaveText('Reviewer')
  })
})
