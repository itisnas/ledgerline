import { http } from 'msw'
import { apiPath } from '../api-path'
import { chaos } from '../health'
import { api } from '../http'
import { activityHandlers } from './activity'
import { applicationHandlers } from './applications'
import { complianceHandlers } from './compliance'
import { authHandlers } from './auth'
import { declarationsHandlers } from './declarations'
import { demoHandlers } from './demo'
import { documentsHandlers } from './documents'
import { entityHandlers } from './entities'
import { forgotPasswordHandlers } from './forgot-password'
import { identityHandlers } from './identity'
import { peopleHandlers } from './people'
import { sessionHandlers } from './session'
import { signUpHandlers } from './sign-up'
import { transferHandlers } from './transfers'

export const handlers = [
  // First: inject the current health mode's failure, or fall through to the real handler.
  http.all(api('/*'), ({ request }) => chaos(apiPath(request))),
  ...authHandlers,
  ...signUpHandlers,
  ...forgotPasswordHandlers,
  ...demoHandlers,
  ...sessionHandlers,
  ...entityHandlers,
  ...transferHandlers,
  ...applicationHandlers,
  ...peopleHandlers,
  ...identityHandlers,
  ...documentsHandlers,
  ...declarationsHandlers,
  ...activityHandlers,
  ...complianceHandlers,
]
