import { write } from '@/mocks/db'

/** Signs a user in straight in the mock database, skipping the sign-in pages. */
export function signInAs(userId: string) {
  write((db) => {
    db.sessionUserId = userId
  })
}
