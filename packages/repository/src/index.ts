/**
 * @hyperspace/repository: the content repository.
 *
 * Payload stores the content model in the `core` schema. This package is the
 * only place that says how: the collections, who may do what, and the seed
 * loader. The app builds screens on it and adds no rule of its own.
 */
export { assertSafeToServe, buildRepositoryConfig, DEFAULT_DATABASE_URL, DEFAULT_SEED_PASSWORD, webOrigins, type RepositoryOptions } from './config'
export { collections, servedOverHttps, users } from './collections'
export { roleOf, userOf, type RepositoryUser } from './context'
export { demoSwitchEnabled, isAppAccount, listDemoUsers, loadSeed, seedPassword, type DemoUser, type SeedReport } from './seed'
export { migrateRepository, openRepository } from './runtime'
export * from './permissions'
