// The API contract: every request and response the app and the mock backend exchange, as zod
// schemas, and every endpoint that carries them. Types are inferred from the schemas, so this is
// the one place a shape is written. The OpenAPI document is built from it too (./openapi.ts).
// One file per area, and its endpoints in ./endpoints; everything is imported from '@/contract'. Imports here name
// the file ('./shared.ts'): vite.config.ts loads the contract to write openapi.json, and Vite's native config loader
// resolves imports the way Node does, with no guessed extensions or folder indexes.
export * from './accounts.ts'
export * from './applications.ts'
export * from './compliance.ts'
export * from './declarations.ts'
export * from './demo.ts'
export * from './endpoint.ts'
export * from './endpoints.ts'
export * from './entities.ts'
export * from './documents.ts'
export * from './identity.ts'
export * from './onboarding.ts'
export * from './payees.ts'
export * from './payments.ts'
export * from './people.ts'
export * from './preview.ts'
export * from './problems.ts'
export * from './session.ts'
export * from './shared.ts'
export * from './statements.ts'
export * from './trades.ts'
export * from './transactions.ts'
