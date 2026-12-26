import type { LucideIcon } from 'lucide-react'
import type { FieldProblem } from '@/domain/field-problem'
import { fieldId } from './field-id'

/** How the error summary names a question. */
export type Question = { label: string; icon: LucideIcon }

/** The error summary's lines: each problem, named by its question and linked to its field. */
export function summaryItems<Field extends string>(
  problems: FieldProblem<Field>[],
  questions: Record<Field, Question>,
) {
  return problems.map(({ field, message }) => ({ fieldId: fieldId(field), message, ...questions[field] }))
}
