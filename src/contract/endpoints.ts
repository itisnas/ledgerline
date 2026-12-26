import { applicationEndpoints } from './endpoints/applications.ts'
import { authEndpoints } from './endpoints/auth.ts'
import { complianceEndpoints } from './endpoints/compliance.ts'
import { demoEndpoints } from './endpoints/demo.ts'
import { entityEndpoints } from './endpoints/entities.ts'

/** Every endpoint of the API, by name. */
export const endpoints = {
  ...authEndpoints,
  ...entityEndpoints,
  ...applicationEndpoints,
  ...demoEndpoints,
  ...complianceEndpoints,
}
