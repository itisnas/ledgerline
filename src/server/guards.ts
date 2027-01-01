// Answers a handler gives instead of doing its work: signed out, not theirs, can't be changed, wrong code.
// Shared here so each handler file stands alone.
import { PROBLEM_CODE, type Application, type Me } from '@/contract'
import { access, type Membership, type Permission } from '@/domain/banking/access'
import { isVerificationCode } from '@/domain/account/accounts'
import { isEditable } from '@/domain/onboarding/applications'
import { problem, ruleProblem } from './responses'
import { applicationsOf } from './store/applications'
import type { StoredApplication } from './store/db'
import { currentUser } from './store/users'

const signedOut = () => problem(PROBLEM_CODE.signed_out, { detail: 'Sign in to continue.' })

/** Runs `then` with the signed-in user; a 401 when signed out. */
export function withUser<Result>(then: (user: Me) => Result) {
  const user = currentUser()

  return user ? then(user) : signedOut()
}

/** Runs `then` with a member of Ledgerline's compliance team, whose console this is; a 403 for a client. */
export function withStaff<Result>(then: (reviewer: Me) => Result) {
  return withUser((user) => (user.kind === 'compliance' ? then(user) : problem(PROBLEM_CODE.compliance_only)))
}

/** A 403 saying why, unless the user's role in this entity allows it and the entity is still active. */
export function refused(entity: Membership, permission: Permission) {
  const answer = access(entity, permission)

  return answer.kind === 'allowed' ? undefined : ruleProblem(answer.code, answer.reason)
}

/** A 422 unless the code is six digits (spec: mocked authentication). */
export function codeProblem(code: string) {
  return isVerificationCode(code) ? undefined : problem(PROBLEM_CODE.code_malformed)
}

type ApplicationAction = (application: StoredApplication, user: Me) => Response | Application

/** Runs `then` with one of the signed-in user's applications. */
export function withApplication(id: string, then: ApplicationAction) {
  return withUser((user) => {
    // Someone else's application is answered as missing, so ids can't be probed.
    const application = applicationsOf(user.id).find((candidate) => candidate.id === id)
    if (!application) return problem(PROBLEM_CODE.application_not_found)

    return then(application, user)
  })
}

/** Runs `then` with the application, if the signed-in user may change it now; otherwise answers why not. */
export function withEditable(id: string, then: ApplicationAction) {
  return withApplication(id, (application, user) =>
    isEditable(application) ? then(application, user) : problem(PROBLEM_CODE.application_not_editable),
  )
}
