import { redirect } from '@tanstack/react-router'
import { isUnauthorized } from '@/web/api/client'

/**
 * Waits for a route's data. A 401 means there is nothing to go on (no sign-in, no sign-up), so it sends the visitor to
 * `to`.
 */
export async function redirectOn401(request: Promise<unknown>, to: '/sign-in' | '/sign-up') {
  try {
    await request
  } catch (error) {
    if (isUnauthorized(error)) throw redirect({ to })

    throw error
  }
}
