import { redirect } from '@tanstack/react-router'
import { isUnauthorized } from '@/web/api/client'

/**
 * Waits for a route's data. A 401 means there is nothing to go on (no sign-in, no sign-up), so it sends the visitor to
 * `to`.
 */
export async function redirectOn401<Data>(request: Promise<Data>, to: '/sign-in' | '/sign-up') {
  try {
    return await request
  } catch (error) {
    if (isUnauthorized(error)) throw redirect({ to })

    throw error
  }
}
