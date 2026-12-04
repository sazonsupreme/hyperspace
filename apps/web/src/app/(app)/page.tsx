import { redirect } from 'next/navigation'
import { APP_BASE } from '@/navigation/registry'

/** `/` is the app. The back office is at `/admin`, and admins know where it is. */
export default function Root() {
  redirect(APP_BASE)
}
