import { PROBLEM_CODE, type Problem, type ProblemCode } from '@/contract'
import { PROBLEM_STATUS } from '@/contract/problem-status'
import type { FieldProblem } from '@/domain/field-problem'
import { PROBLEM_TITLE, type RuleCode, type WordedCode } from './problems'

/** An error that names its code in its type too, so a route can tell one its contract doesn't list. */
export class ProblemResponse<Code extends ProblemCode> extends Response {
  readonly code: Code

  constructor(body: Omit<Problem, 'status'> & { code: Code }, headers: Record<string, string> = {}) {
    const status = PROBLEM_STATUS[body.code]
    super(JSON.stringify({ ...body, status } satisfies Problem), {
      status,
      headers: { 'Content-Type': 'application/problem+json', ...headers },
    })
    this.code = body.code
  }
}

type Details = { detail?: string; errors?: Record<string, string> }

/** Every error uses one shape (RFC 9457), so the client reads them all the same way. */
export const problem = <Code extends WordedCode>(code: Code, details: Details = {}) =>
  new ProblemResponse({ code, title: PROBLEM_TITLE[code], ...details })

/** A problem in the words of the rule that refused. */
export const ruleProblem = <Code extends RuleCode>(code: Code, title: string, errors?: Record<string, string>) =>
  new ProblemResponse({ code, title, errors })

/** A problem naming each field to fix. */
export function invalidFields<Code extends WordedCode>(code: Code, problems: FieldProblem<string>[]) {
  return problem(code, { errors: Object.fromEntries(problems.map(({ field, message }) => [field, message])) })
}

/** Retry-After tells the client when it is worth trying again. */
export function unavailable(title: string, detail?: string) {
  return new ProblemResponse({ code: PROBLEM_CODE.unavailable, title, detail }, { 'Retry-After': '30' })
}
