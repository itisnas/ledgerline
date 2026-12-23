// The API contract: every request and response the app and the mock backend exchange, as zod
// schemas, and every endpoint that carries them. Types are inferred from the schemas, so this is
// the one place a shape is written. The OpenAPI document is built from it too (./openapi.ts).
// One file per area; everything is imported from '@/contract'.
export * from './applications'
export * from './compliance'
export * from './declarations'
export * from './demo'
export * from './endpoints'
export * from './entities'
export * from './documents'
export * from './identity'
export * from './onboarding'
export * from './people'
export * from './session'
export * from './shared'
