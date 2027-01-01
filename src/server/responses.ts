import { HttpResponse } from 'msw'
import { PROBLEM_CODE, type Problem } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { PROBLEMS, RULE_STATUS, type RuleCode, type WordedCode } from './problems'

function answer(body: Problem, headers: Record<string, string> = {}) {
  return HttpResponse.json(body, {
    status: body.status,
    headers: { 'Content-Type': 'application/problem+json', ...headers },
  })
}

type Details = { detail?: string; errors?: Record<string, string> }

/** Every error uses one shape (RFC 9457), so the client reads them all the same way. */
export const problem = (code: WordedCode, details: Details = {}) => answer({ code, ...PROBLEMS[code], ...details })

/** A problem in the words of the rule that refused. */
export const ruleProblem = (code: RuleCode, title: string, errors?: Record<string, string>) =>
  answer({ code, title, status: RULE_STATUS[code], errors })

/** A problem naming each field to fix. */
export function invalidFields(code: WordedCode, problems: FieldProblem<string>[]) {
  return problem(code, { errors: Object.fromEntries(problems.map(({ field, message }) => [field, message])) })
}

/** Retry-After tells the client when it is worth trying again. */
export function unavailable(title: string, detail?: string) {
  return answer({ code: PROBLEM_CODE.unavailable, ...PROBLEMS.unavailable, title, detail }, { 'Retry-After': '30' })
}
