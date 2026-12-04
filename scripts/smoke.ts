/**
 * Checks every running service and the seeded data, one line each.
 *
 *   pnpm smoke
 *
 * It looks from the outside, the way a person or another service would: over
 * HTTP for the app and the mocks, and one query for the database.
 */
import { buildSeed } from '@hyperspace/seed'
import pg from 'pg'
import { databaseUrl, mocksUrl, settings, webUrl } from './lib/settings'

const results: Array<{ name: string; ok: boolean; detail: string }> = []

async function check(name: string, run: () => Promise<string>): Promise<void> {
  try {
    results.push({ name, ok: true, detail: await run() })
  } catch (error) {
    results.push({ name, ok: false, detail: (error as Error).message })
  }
}

const get = async (url: string, init?: RequestInit) => fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(5000), ...init })
const expectStatus = (response: Response, status: number, what: string) => {
  if (response.status !== status) throw new Error(`${what} answered ${response.status}, expected ${status}`)
}

const seed = buildSeed()

await check('postgres', async () => {
  const client = new pg.Client({ connectionString: process.env.HS_DATABASE_URL ?? databaseUrl(), connectionTimeoutMillis: 3000 })
  await client.connect()
  try {
    const { rows } = await client.query<{ n: string }>('SELECT count(*) AS n FROM core.users')
    if (Number(rows[0]!.n) < seed.users.length) throw new Error(`core.users has ${rows[0]!.n} rows; the seed has ${seed.users.length}. Run \`pnpm stack seed\`.`)
    return `${rows[0]!.n} users in core.users`
  } finally {
    await client.end()
  }
})

await check('web: sign-in page', async () => {
  expectStatus(await get(`${webUrl}/app/sign-in`), 200, 'The sign-in page')
  return 'answers 200'
})

await check('web: the app needs a session', async () => {
  const response = await get(`${webUrl}/app`)
  if (response.status < 300 || response.status > 399 || !response.headers.get('location')?.includes('/app/sign-in')) throw new Error(`/app answered ${response.status} without sending a stranger to sign in`)
  return 'a stranger is sent to sign in'
})

await check('web: a seeded user can sign in', async () => {
  const user = seed.users.find((u) => u.role === 'editor')!
  const response = await get(`${webUrl}/api/users/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password: settings.seedPassword }),
  })
  expectStatus(response, 200, 'Sign-in')
  const body = (await response.json()) as { user?: { role?: string } }
  if (body.user?.role !== 'editor') throw new Error('Signed in, but not as an editor')
  return `${user.email} signs in as an editor`
})

await check('web: the API tells a stranger nothing', async () => {
  const body = (await (await get(`${webUrl}/api/users`)).json()) as { docs?: unknown[]; errors?: unknown[] }
  if (body.docs?.length) throw new Error('The users API listed users to a stranger')
  return 'no user is listed without a session'
})

await check('mocks: health', async () => {
  expectStatus(await get(`${mocksUrl}/health`), 200, 'The mocks')
  return 'answers 200'
})

await check('mocks: the catalog partner', async () => {
  const response = await get(`${mocksUrl}/partners/catalog/items`)
  expectStatus(response, 200, 'The catalog')
  const { items } = (await response.json()) as { items: unknown[] }
  return `${items.length} items`
})

await check('mocks: the control endpoint is closed without its header', async () => {
  expectStatus(await get(`${mocksUrl}/control/modes`), 403, 'The control endpoint')
  return 'answers 403'
})

const width = Math.max(...results.map((r) => r.name.length))
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.name.padEnd(width)}  ${r.detail}`)
const failed = results.filter((r) => !r.ok)
if (failed.length) {
  console.error(`\n${failed.length} of ${results.length} checks failed. Is the stack up (\`pnpm stack up\`) and seeded (\`pnpm stack seed\`)?`)
  process.exit(1)
}
console.log(`\nAll ${results.length} checks passed.`)
