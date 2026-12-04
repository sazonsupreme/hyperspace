import { ROLE_LABELS } from '@hyperspace/repository/permissions'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@hyperspace/ui/components/card'
import type { Metadata } from 'next'
import { PermissionDenied } from '@/components/permission-denied'
import { screenAccess } from '@/data'
import { shown } from '@/display'
import { navigationFor } from '@/navigation/visible'
import { PRODUCT_NAME } from '@/product'

export const metadata: Metadata = { title: 'Home' }

/**
 * Home. The starter's is empty on purpose: it shows who is signed in and what
 * their role can reach, which is everything the shell knows.
 */
export default async function HomePage() {
  const access = await screenAccess('home')
  if (!access.allowed) return <PermissionDenied screen={access.screen.label} />
  const { user } = access.session
  const reachable = navigationFor(user.role).flatMap((section) => section.items).filter((item) => item.screen.id !== 'home')

  return (
    <>
      <h1 className="text-lg font-semibold">Home</h1>
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Welcome to {PRODUCT_NAME}</CardTitle>
          <CardDescription data-testid="signed-in-as">
            Signed in as {shown(user.name)}, {ROLE_LABELS[user.role]}.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          <p>This is a prototype on synthetic data. Nothing here is a real person, company or product.</p>
          {reachable.length ? (
            <ul className="list-disc pl-5" data-testid="reachable">
              {reachable.map((item) => (
                <li key={item.screen.id}>
                  {item.screen.label}: {item.level === 'act' ? 'you can work in it' : 'you can read it'}
                </li>
              ))}
            </ul>
          ) : (
            <p>Your role has no other screens yet.</p>
          )}
        </CardContent>
      </Card>
    </>
  )
}
