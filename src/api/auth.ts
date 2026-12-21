import { queryOptions } from '@tanstack/react-query'
import { apiClient } from './client'
import type { Me, MfaChallenge, SignInRequest } from './types'

/** The code waiting to be entered after a password sign-in. A 401 means there isn't one. */
export function mfaChallengeQuery() {
  return queryOptions({
    queryKey: ['auth', 'mfa'],
    queryFn: ({ signal }) => apiClient.get<MfaChallenge>('/auth/mfa', signal),
  })
}

export function signIn(request: SignInRequest) {
  return apiClient.post<MfaChallenge>('/auth/sign-in', request)
}

export function verifyCode(code: string) {
  return apiClient.post<Me>('/auth/mfa', { code })
}
