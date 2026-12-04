import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/**
 * The seeded SYNTHETIC users: two per role, sharing one throwaway password
 * (packages/seed). The default here matches .env.example.
 */
const PASSWORD = process.env.HS_SEED_USER_PASSWORD ?? 'synthetic-demo-only-0000'

export const ROLES = {
  admin: { label: 'Admin' },
  editor: { label: 'Editor' },
  reviewer: { label: 'Reviewer' },
  viewer: { label: 'Viewer' },
} as const

export type RoleKey = keyof typeof ROLES

export const emailOf = (role: RoleKey, n: 1 | 2 = 1) => `${role}${n}@example.test`

/** The name the app shows for a seeded user: the stored name without its SYNTHETIC marker. */
export const nameOf = (role: RoleKey, n: 1 | 2 = 1) => `${ROLES[role].label} ${n}`

/** Fills in the sign-in page and submits it. Does not assert where it lands. */
export async function submitSignIn(page: Page, email: string, password: string = PASSWORD) {
  await page.goto('/app/sign-in')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Signs in as a seeded user of this role and waits for Home. */
export async function signIn(page: Page, role: RoleKey, n: 1 | 2 = 1) {
  await submitSignIn(page, emailOf(role, n))
  await expect(page).toHaveURL(/\/app$/)
  await expect(page.getByTestId('signed-in-as')).toContainText(nameOf(role, n))
}

/** The IDs of the navigation items on screen, in order. */
export const navIds = (page: Page) => page.locator('[data-nav]').evaluateAll((links) => links.map((link) => link.getAttribute('data-nav')))

/** No serious or critical accessibility problem on the page as it stands (WCAG 2.1 AA). */
export async function expectAccessible(page: Page) {
  // A dialog or menu fading in has lower contrast than it will have: wait for opening animations that end.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))))
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const blocking = results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
  // Each problem with the element it is on, so a failure says where to look.
  expect(blocking.flatMap((v) => v.nodes.map((node) => `${v.id}: ${node.target.join(' ')} ${node.failureSummary?.split('\n')[1]?.trim() ?? ''}`))).toEqual([])
}

/** The message on the sign-in form. Next.js keeps its own empty alert region on every page, so name ours. */
export const formError = (page: Page) => page.locator('[data-slot="alert"]')
