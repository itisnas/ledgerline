import { endpoints, type IdentityAnswers } from '@/contract'
import { withIdentity } from '@/domain/onboarding/application-saves'
import {
  identityProblems,
  identityRefusal,
  submittedIdentity,
  uploadProblems,
  withIdentityAnswers,
  type IdentityRefusal,
} from '@/domain/onboarding/identity'
import { withEditable } from '../guards'
import { route, routeWithBody } from '../http'
import { latency } from '../latency'
import { invalidFields, problem } from '../responses'
import { saveSection } from '../store/applications'
import type { StoredApplication } from '../store/db'
import { demoSettings } from '../store/demo'

/** Why the check can't be changed or submitted, in the API's words. */
const REFUSED: Record<IdentityRefusal, string> = {
  'under way': 'Your identity check is already under way',
  verified: 'Your identity is already verified',
}

function saveAnswers(application: StoredApplication, answers: IdentityAnswers) {
  const refusal = identityRefusal(application.identity)
  if (refusal) return problem(409, REFUSED[refusal])

  const badFiles = uploadProblems(answers)
  if (badFiles.length > 0) return invalidFields('A file can’t be uploaded', badFiles)

  return saveSection(application.id, (stored) =>
    withIdentity(stored, withIdentityAnswers(stored.identity, answers, Date.now())),
  )
}

function submit(application: StoredApplication) {
  const refusal = identityRefusal(application.identity)
  if (refusal) return problem(409, REFUSED[refusal])

  const missing = identityProblems(application.identity)
  if (missing.length > 0) return invalidFields('Your identity check isn’t finished', missing)

  const demo = demoSettings()
  const options = { now: Date.now(), speed: demo.timeSpeed, outcome: demo.idChecks }

  return saveSection(application.id, (stored) => withIdentity(stored, submittedIdentity(stored.identity, options)))
}

export const identityHandlers = [
  routeWithBody(endpoints.saveIdentity, async (answers, { id }) => {
    await latency()

    return withEditable(id, (application) => saveAnswers(application, answers))
  }),

  route(endpoints.submitIdentity, async ({ id }) => {
    await latency()

    return withEditable(id, submit)
  }),
]
