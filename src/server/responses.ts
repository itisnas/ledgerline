import { HttpResponse } from 'msw'
import type { Problem } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'

type ProblemDetails = { detail?: string; errors?: Record<string, string> }

/** Every error uses one shape (RFC 9457), so the client reads them all the same way. */
export function problem(
  status: number,
  title: string,
  details: ProblemDetails = {},
  headers: Record<string, string> = {},
) {
  const body: Problem = { title, status, ...details }

  return HttpResponse.json(body, {
    status,
    headers: { 'Content-Type': 'application/problem+json', ...headers },
  })
}

/** A 422 naming each field to fix. */
export function invalidFields(title: string, problems: FieldProblem<string>[]) {
  const errors = Object.fromEntries(problems.map(({ field, message }) => [field, message]))

  return problem(422, title, { errors })
}

/** Retry-After tells the client when it is worth trying again. */
export function unavailable(title: string, detail?: string) {
  return problem(503, title, { detail }, { 'Retry-After': '30' })
}
