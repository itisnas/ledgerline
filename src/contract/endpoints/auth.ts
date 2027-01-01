import { z } from 'zod'
import type { AnyEndpoint } from '../endpoint.ts'
import {
  CodeRequest,
  EmailChallenge,
  Health,
  Me,
  MfaChallenge,
  ResetLinkRequest,
  ResetLinkSent,
  SignInRequest,
  SignUpRequest,
} from '../session.ts'

/** Signing in and up, and who is signed in. */
export const authEndpoints = {
  signIn: {
    method: 'POST',
    path: '/auth/sign-in',
    access: 'public',
    summary: 'Check an email and password, then send a two-step verification code.',
    body: SignInRequest,
    response: MfaChallenge,
  } satisfies AnyEndpoint,
  mfaChallenge: {
    method: 'GET',
    path: '/auth/mfa',
    access: 'public',
    summary: 'The code waiting to be entered after a password sign-in. 401 if there is none.',
    response: MfaChallenge,
  } satisfies AnyEndpoint,
  verifyCode: {
    method: 'POST',
    path: '/auth/mfa',
    access: 'public',
    summary: 'Check the two-step verification code and start the session.',
    body: CodeRequest,
    response: Me,
  } satisfies AnyEndpoint,
  signOut: {
    method: 'POST',
    path: '/auth/sign-out',
    access: 'public',
    summary: 'End the session. Fine when nobody is signed in.',
    response: z.object({}),
  } satisfies AnyEndpoint,
  signUp: {
    method: 'POST',
    path: '/auth/sign-up',
    access: 'public',
    summary: 'Start an account, then email a code to confirm the address. 409 if the email already has one.',
    body: SignUpRequest,
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  emailChallenge: {
    method: 'GET',
    path: '/auth/verify-email',
    access: 'public',
    summary: 'The email code waiting to be entered after sign-up. 401 if there is none.',
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  verifyEmail: {
    method: 'POST',
    path: '/auth/verify-email',
    access: 'public',
    summary: 'Check the email code, create the account and start the session.',
    body: CodeRequest,
    response: Me,
  } satisfies AnyEndpoint,
  resendEmailCode: {
    method: 'POST',
    path: '/auth/verify-email/resend',
    access: 'public',
    summary: 'Email a new sign-up code. The old one stops working.',
    response: EmailChallenge,
  } satisfies AnyEndpoint,
  sendResetLink: {
    method: 'POST',
    path: '/auth/forgot-password',
    access: 'public',
    summary: 'Email a password reset link, if the address has an account. Answers the same either way.',
    body: ResetLinkRequest,
    response: ResetLinkSent,
  } satisfies AnyEndpoint,
  me: {
    method: 'GET',
    path: '/me',
    access: 'signed_in',
    summary: 'The signed-in user.',
    response: Me,
  } satisfies AnyEndpoint,
  health: {
    method: 'GET',
    path: '/health',
    access: 'public',
    summary: 'Backend health, per service.',
    response: Health,
  } satisfies AnyEndpoint,
}
