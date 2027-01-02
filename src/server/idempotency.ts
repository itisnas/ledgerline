import type { HttpResponseResolver } from 'msw'
import { PROBLEM_CODE } from '@/contract'
import { apiPath } from './api-path'
import { problem } from './responses'
import type { StoredResponse } from './store/db'
import { rememberAnswer, rememberedAnswer } from './store/idempotency'
import { currentUser } from './store/users'

/** Tells one request body from another. A hash, so a long form isn’t stored again beside its answer. */
async function hashOfBody(request: Request) {
  const hash = await crypto.subtle.digest('SHA-256', await request.clone().arrayBuffer())

  return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

function replay({ status, body }: StoredResponse) {
  return Response.json(body, { status, headers: { 'Idempotent-Replayed': 'true' } })
}

/**
 * The requests being answered now: each one's key, and the hash of its body.
 * ponytail: one page's memory, so a key sent from two tabs at once is missed; a real backend keeps these in its database.
 */
const running = new Map<string, string>()

/** The answer to a request whose key was sent before; none for a new key, which runs the handler. */
function answerForKeySent(scopedKey: string, bodyHash: string) {
  const seen = rememberedAnswer(scopedKey)
  const firstHash = seen?.bodyHash ?? running.get(scopedKey)

  if (!firstHash) return undefined
  if (firstHash !== bodyHash) return problem(PROBLEM_CODE.idempotency_key_reused)
  if (!seen) return problem(PROBLEM_CODE.idempotency_key_in_use)

  return replay(seen)
}

/** A refusal or a server error wrote nothing, so it isn't kept: the same request can be sent again, decided afresh. */
async function rememberSuccess(scopedKey: string, bodyHash: string, answer: unknown) {
  if (!(answer instanceof Response) || !answer.ok) return

  const body: unknown = await answer.clone().json()
  rememberAnswer(scopedKey, { bodyHash, status: answer.status, body })
}

/**
 * Wraps a POST handler. The request must carry an Idempotency-Key; when the same user sends the same request with a key
 * seen before, it gets the first response back, and the write does not run again. While the first is still running there
 * is no response to give, so it gets a 409.
 */
export function idempotent(handler: HttpResponseResolver): HttpResponseResolver {
  return async (info) => {
    const { request } = info
    const key = request.headers.get('Idempotency-Key')
    if (!key) return problem(PROBLEM_CODE.idempotency_key_missing)

    // An answer belongs to a user, so with nobody signed in there is none to find or keep.
    const user = currentUser()
    if (!user) return handler(info)

    const scopedKey = `${user.id} ${request.method} ${apiPath(request)} ${key}`
    const bodyHash = await hashOfBody(request)

    const earlier = answerForKeySent(scopedKey, bodyHash)
    if (earlier) return earlier

    running.set(scopedKey, bodyHash)
    try {
      const answer = await handler(info)
      await rememberSuccess(scopedKey, bodyHash, answer)

      return answer
    } finally {
      running.delete(scopedKey)
    }
  }
}
