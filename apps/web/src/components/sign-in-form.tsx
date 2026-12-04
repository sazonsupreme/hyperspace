'use client'

import { Alert, AlertDescription } from '@hyperspace/ui/components/alert'
import { Button } from '@hyperspace/ui/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import { Field, FieldGroup, FieldLabel } from '@hyperspace/ui/components/field'
import { Input } from '@hyperspace/ui/components/input'
import { CircleAlertIcon } from 'lucide-react'
import { useActionState } from 'react'
import { signInAction, type SignInState } from '@/app/(app)/app/actions'
import { PRODUCT_NAME } from '@/product'

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signInAction, {})
  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl font-bold">Sign in to {PRODUCT_NAME}</CardTitle>
        <CardDescription>Sign in as one of the prototype&apos;s demo users.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action={action}>
          <FieldGroup>
            {state.error ? (
              <Alert variant="destructive" role="alert">
                <CircleAlertIcon aria-hidden="true" />
                <AlertDescription>{state.error}</AlertDescription>
              </Alert>
            ) : null}
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" name="email" type="email" autoComplete="username" placeholder="editor1@example.test" defaultValue={state.email} required />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input id="password" name="password" type="password" autoComplete="current-password" required />
            </Field>
            <Field>
              <Button type="submit" disabled={pending}>
                {pending ? 'Signing in…' : 'Sign in'}
              </Button>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
