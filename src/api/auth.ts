import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import { endpoints, type SignInRequest } from './contract'

/** The code waiting to be entered after a password sign-in. A 401 means there isn't one. */
export function mfaChallengeQuery() {
  return queryOptions({
    queryKey: ['auth', 'mfa'],
    queryFn: ({ signal }) => apiClient.get(endpoints.mfaChallenge, signal),
  })
}

export function signIn(request: SignInRequest) {
  return apiClient.send(endpoints.signIn, request)
}

export function verifyCode(code: string) {
  return apiClient.send(endpoints.verifyCode, { code })
}
