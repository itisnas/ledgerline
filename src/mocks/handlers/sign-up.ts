import { endpoints, type EmailChallenge, type Me } from '@/api/contract'
import { read, write, type PendingSignUp, type StoredEntity } from '../db'
import { SAM_ID } from '../user-ids'
import { latency, route, routeWithBody } from '../http'
import { firstName } from '@/lib/format'
import { problem } from '../responses'
import { newApplication, newReference } from '../seed-applications'
import { codeProblem, userWithEmail } from './auth'

const noPendingSignUp = () => problem(401, 'Sign up again', { detail: 'Fill in the sign-up form first.' })

const challengeFor = (pending: PendingSignUp): EmailChallenge => ({ codeSentTo: pending.email })

function pendingChallenge() {
  const pending = read().pendingSignUp
  return pending ? challengeFor(pending) : noPendingSignUp()
}

/** Sam is the demo's first-time user, so his email may sign up again and again (decisions: sign-up). */
function isTaken(email: string) {
  const user = userWithEmail(email)
  return user !== undefined && user.id !== SAM_ID
}

/** A new client and their first Draft application, named after them since the form asks no business name. */
function createAccount(pending: PendingSignUp): Me {
  const user: Me = { id: `u-${crypto.randomUUID()}`, ...pending, kind: 'client' }
  const now = new Date().toISOString()
  const entity: StoredEntity = {
    id: crypto.randomUUID(),
    name: `${firstName(pending.name)}’s business`,
    type: 'Company',
    status: 'Draft',
    role: 'Administrator',
    updatedAt: now,
    userId: user.id,
  }
  const application = newApplication({ id: entity.id, reference: newReference(now), entityName: entity.name, userId: user.id, startedAt: now })
  write((db) => {
    db.users.push(user)
    db.entities.push(entity)
    db.applications.push(application)
  })
  return user
}

export const signUpHandlers = [
  routeWithBody(endpoints.signUp, async ({ name, email, phone }) => {
    await latency('critical')
    if (isTaken(email)) return problem(409, 'An account with this email already exists.')

    const pending = { name: name.trim(), email: email.trim(), phone: phone.trim() }
    write((db) => {
      db.pendingSignUp = pending
    })
    return challengeFor(pending)
  }),

  route(endpoints.emailChallenge, async () => {
    await latency('critical')
    return pendingChallenge()
  }),

  // No code is really sent, so a resend only needs to confirm where it went.
  route(endpoints.resendEmailCode, async () => {
    await latency('critical')
    return pendingChallenge()
  }),

  routeWithBody(endpoints.verifyEmail, async ({ code }) => {
    await latency('critical')
    const pending = read().pendingSignUp
    if (!pending) return noPendingSignUp()
    const wrongCode = codeProblem(code)
    if (wrongCode) return wrongCode

    // Sam's account is seeded, so only a new email creates one.
    const user = userWithEmail(pending.email) ?? createAccount(pending)
    write((db) => {
      db.sessionUserId = user.id
      db.pendingSignUp = null
    })
    return user
  }),
]
