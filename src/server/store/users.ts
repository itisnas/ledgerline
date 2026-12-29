import type { Me, Reviewer } from '@/contract'
import { sameEmail } from '@/domain/account/accounts'
import { read, write } from './db'

export function userWithEmail(email: string) {
  return read().users.find((user) => sameEmail(user.email, email))
}

/** A user the database names, e.g. from a pending sign-in. One it doesn't have is a bug, so it throws. */
export function userById(userId: string) {
  const user = read().users.find((candidate) => candidate.id === userId)
  if (!user) throw new Error(`No user ${userId}`)

  return user
}

export function addUser(user: Me) {
  write((db) => {
    db.users.push(user)
  })
}

/** The compliance team: everyone with a compliance title. */
export function reviewers(): Reviewer[] {
  return read().users.flatMap(({ id, name, title }) => (title ? [{ id, name, title }] : []))
}

export function currentUser(): Me | undefined {
  const db = read()

  return db.users.find((user) => user.id === db.sessionUserId)
}
