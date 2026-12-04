'use server'

/**
 * The server actions for signing in and out. An action is reachable by a
 * direct POST, so each one checks its own input and goes through the data
 * module, which checks the caller.
 */
import { redirect } from 'next/navigation'
import { signIn, signOut, switchDemoUser } from '@/data'
import { APP_BASE } from '@/navigation/registry'

export interface SignInState {
  error?: string
  email?: string
}

/** One answer for every way a sign-in can fail, so the page never says which addresses are real. */
const REFUSED = "That email and password don't match a user."

export async function signInAction(_previous: SignInState, formData: FormData): Promise<SignInState> {
  const email = formData.get('email')
  const password = formData.get('password')
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return { error: 'Enter your email and your password.', email: typeof email === 'string' ? email : undefined }
  }
  const result = await signIn(email.trim(), password)
  if (!result.ok) return { error: REFUSED, email }
  redirect(APP_BASE)
}

export async function signOutAction(): Promise<void> {
  await signOut()
  redirect(`${APP_BASE}/sign-in`)
}

export async function switchUserAction(formData: FormData): Promise<void> {
  const userId = formData.get('userId')
  if (typeof userId !== 'string') return
  const result = await switchDemoUser(userId)
  if (result.ok) redirect(APP_BASE)
}
