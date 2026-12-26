import { notFound } from '@tanstack/react-router'
import { ApiError } from './client'

/** A loader's `.catch`: a 404 opens the not-found page, and any other failure is still the route's error. */
export function notFoundOn404(error: unknown): never {
  if (error instanceof ApiError && error.status === 404) throw notFound()

  throw error
}
