import { PROBLEM_CODE, SECTION, endpoints, type IdentityAnswers } from '@/contract'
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
import type { WordedCode } from '../problems'
import { invalidFields, problem } from '../responses'
import { saveSection } from '../store/applications'
import type { StoredApplication } from '../store/db'
import { demoSettings } from '../store/demo'
import { staleSection } from '../versions'

/** Why the check can't be changed or submitted, as the API's code. */
const REFUSED = {
  'under way': PROBLEM_CODE.id_check_under_way,
  verified: PROBLEM_CODE.id_check_verified,
} satisfies Record<IdentityRefusal, WordedCode>

function saveIdentity(application: StoredApplication, answers: IdentityAnswers, seen: number) {
  const identity = withIdentityAnswers(application.identity, answers, Date.now())
  const sent = { section: SECTION.identity, seen, saved: withIdentity(application, identity) }
  // First, so a check submitted somewhere else is told as newer answers to load.
  const stale = staleSection(application, sent)
  if (stale) return stale

  const refusal = identityRefusal(application.identity)
  if (refusal) return problem(REFUSED[refusal])

  const badFiles = uploadProblems(answers)
  if (badFiles.length > 0) return invalidFields(PROBLEM_CODE.file_not_accepted, badFiles)

  return saveSection(application.id, () => sent.saved)
}

function submit(application: StoredApplication) {
  const refusal = identityRefusal(application.identity)
  if (refusal) return problem(REFUSED[refusal])

  const missing = identityProblems(application.identity)
  if (missing.length > 0) return invalidFields(PROBLEM_CODE.id_check_incomplete, missing)

  const demo = demoSettings()
  const options = { now: Date.now(), speed: demo.timeSpeed, outcome: demo.idChecks }

  return saveSection(application.id, (stored) => withIdentity(stored, submittedIdentity(stored.identity, options)))
}

export const identityHandlers = [
  routeWithBody(endpoints.saveIdentity, async (answers, { id }, seen) => {
    await latency()

    return withEditable(id, (application) => saveIdentity(application, answers, seen))
  }),

  route(endpoints.submitIdentity, async ({ id }) => {
    await latency()

    return withEditable(id, submit)
  }),
]
