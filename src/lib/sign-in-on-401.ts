import { redirect } from '@tanstack/react-router'
import { ApiError } from '@/api/client'

/** Waits for a route's data. A 401 means there is no sign-in to go on, so it sends the visitor to sign in. */
export async function signInOn401(request: Promise<unknown>) {
  try {
    await request
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) throw redirect({ to: '/sign-in' })
    throw error
  }
}
