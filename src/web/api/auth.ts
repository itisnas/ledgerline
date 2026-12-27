import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { queryKeys } from './query-keys'
import { endpoints, type SignInRequest, type SignUpRequest } from '@/contract'

/** The code waiting to be entered after a password sign-in. A 401 means there isn't one. */
export function mfaChallengeQuery() {
  return queryOptions({
    queryKey: queryKeys.auth.mfa,
    queryFn: ({ signal }) => apiClient.get(endpoints.mfaChallenge, signal),
  })
}

export function signIn(request: SignInRequest) {
  return apiClient.send(endpoints.signIn, request)
}

export function verifyCode(code: string) {
  return apiClient.send(endpoints.verifyCode, { code })
}

export function signOut() {
  return apiClient.send(endpoints.signOut, undefined)
}

/** The email code waiting to be entered after sign-up. A 401 means there isn't one. */
export function emailChallengeQuery() {
  return queryOptions({
    queryKey: queryKeys.auth.verifyEmail,
    queryFn: ({ signal }) => apiClient.get(endpoints.emailChallenge, signal),
  })
}

export function signUp(request: SignUpRequest) {
  return apiClient.send(endpoints.signUp, request)
}

export function verifyEmail(code: string) {
  return apiClient.send(endpoints.verifyEmail, { code })
}

export function resendEmailCode() {
  return apiClient.send(endpoints.resendEmailCode, undefined)
}

export function sendResetLink(email: string) {
  return apiClient.send(endpoints.sendResetLink, { email })
}
