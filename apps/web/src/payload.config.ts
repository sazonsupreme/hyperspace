/**
 * The app's Payload config. Everything about the content model comes from
 * @hyperspace/repository; this file adds only what belongs to this app: where
 * the back office's generated files live.
 */
import { resolve } from 'node:path'
import { buildRepositoryConfig } from '@hyperspace/repository'
import { PRODUCT_NAME } from '@/product'

export default buildRepositoryConfig({
  admin: {
    user: 'users',
    importMap: { baseDir: resolve(process.cwd(), 'src') },
    meta: { titleSuffix: ` · ${PRODUCT_NAME} back office` },
  },
  typescript: { outputFile: process.env.HS_PAYLOAD_TYPES_OUT ?? resolve(process.cwd(), 'src/payload-types.ts') },
  // `pnpm payload migrate:create` writes here. The app itself never migrates.
  migrationDir: process.env.HS_REPOSITORY_MIGRATIONS ?? resolve(process.cwd(), '../../packages/repository/migrations'),
})
