import { buildMocks } from './app'

const port = Number(process.env.HS_MOCKS_PORT ?? 4010)
// Loopback unless told otherwise. A container sets HS_MOCKS_HOST=0.0.0.0.
const host = process.env.HS_MOCKS_HOST ?? '127.0.0.1'

const app = buildMocks()
await app.listen({ port, host })
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => void app.close().then(() => process.exit(0)))
