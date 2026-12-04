import { OrbitIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignInForm } from '@/components/sign-in-form'
import { getSession } from '@/data'
import { APP_BASE } from '@/navigation/registry'
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/product'

export const metadata: Metadata = { title: 'Sign in' }

/** Rendered on every request: who is signed in decides what this shows. */
export const dynamic = 'force-dynamic'

export default async function SignInPage() {
  if (await getSession()) redirect(APP_BASE)
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-medium">
            <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <OrbitIcon className="size-4" aria-hidden="true" />
            </div>
            {PRODUCT_NAME}
          </div>
          <span className="text-xs text-foreground/80">{PRODUCT_TAGLINE}</span>
        </div>
        <SignInForm />
      </div>
    </main>
  )
}
