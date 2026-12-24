// Answers a handler gives instead of doing its work: signed out, not theirs, can't be changed, wrong code.
// Shared here so each handler file stands alone.
import type { Application } from '@/contract'
import { access, type Membership, type Permission } from '@/domain/banking/access'
import { CODE_PROBLEM, isVerificationCode } from '@/domain/account/accounts'
import { isEditable } from '@/domain/onboarding/applications'
import { problem } from './responses'
import { applicationsOf } from './store/applications'
import type { StoredApplication } from './store/db'
import { currentUser } from './store/users'

export const signedOut = () => problem(401, 'You’re signed out', { detail: 'Sign in to continue.' })

/** A 401 when signed out, a 403 for a client: the compliance console's endpoints are for Ledgerline staff. */
export function staffOnly() {
  const user = currentUser()
  if (!user) return signedOut()

  return user.kind === 'compliance' ? undefined : problem(403, 'This is for Ledgerline’s compliance team')
}

/** A 403 saying why, unless the user's role in this entity allows it and the entity is still active. */
export function refused(entity: Membership, permission: Permission) {
  const answer = access(entity, permission)

  return answer.kind === 'allowed' ? undefined : problem(403, answer.reason)
}

/** A 422 unless the code is six digits (spec: mocked authentication). */
export function codeProblem(code: string) {
  return isVerificationCode(code) ? undefined : problem(422, CODE_PROBLEM)
}

/** Runs `then` with the application, if the signed-in user may change it now; otherwise answers why not. */
export function withEditable(id: string, then: (application: StoredApplication) => Response | Application) {
  const user = currentUser()
  if (!user) return signedOut()

  // Someone else's application is answered as missing, so ids can't be probed.
  const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
  if (!application) return problem(404, 'No such application')

  if (!isEditable(application)) return problem(409, 'This application can’t be changed now')

  return then(application)
}
