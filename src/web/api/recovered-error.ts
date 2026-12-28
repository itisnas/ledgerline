import { ApiError } from './client'

/**
 * What React says when drawing failed and drawing again at once didn't. A panel asking for something new does this now
 * and then when the answer is an error: React goes back to what it was showing, then the panel shows the error. So the API's
 * errors aren't reported again here; any other is a bug, reported as React would.
 */
export function onRecoveredError(error: unknown) {
  if (error instanceof Error && error.cause instanceof ApiError) return

  reportError(error)
}
