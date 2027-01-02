import { API_PREFIX } from '@/contract'

/** The path after the API prefix, e.g. "/me". */
export function apiPath(request: Request) {
  return new URL(request.url).pathname.slice(API_PREFIX.length)
}
