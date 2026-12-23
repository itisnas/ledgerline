import type { SignUpDetails } from '@/domain/account/accounts'
import { read, write } from './db'

/** Who signed in with a password and still has to enter the code. */
export const pendingSignInUserId = () => read().pendingSignInUserId

export function awaitSignInCode(userId: string) {
  write((db) => {
    db.pendingSignInUserId = userId
  })
}

export function finishSignIn(userId: string) {
  write((db) => {
    db.sessionUserId = userId
    db.pendingSignInUserId = null
  })
}

export function endSession() {
  write((db) => {
    db.sessionUserId = null
    db.pendingSignInUserId = null
    db.pendingSignUp = null
  })
}

/** Who signed up and still has to enter the email code. */
export const pendingSignUp = () => read().pendingSignUp

export function awaitSignUpCode(details: SignUpDetails) {
  write((db) => {
    db.pendingSignUp = details
  })
}

export function finishSignUp(userId: string) {
  write((db) => {
    db.sessionUserId = userId
    db.pendingSignUp = null
  })
}
