// oxlint-disable-next-line no-restricted-imports -- this is the wrapper
import { createFormHookContexts, useStore } from '@tanstack/react-form'
import type { FieldProblem } from '@/domain/field-problem'

/** Part of a form's state, kept up to date: `useStore(form.store, (state) => state.values.email)`. */
export { useStore }

/** A field component reads its field, and the form it is in, from these. Features bind their own fields with them. */
export const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts()

/** A validator's error as words: zod's issues carry a message, a hand-written validator returns the words. */
function messageOf(error: unknown) {
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string')
    return error.message

  return undefined
}

/**
 * The domain's problems as TanStack Form field errors, for a form validated by a domain rule rather than a zod schema:
 * the rule is the one the server runs, so the form and the API never disagree.
 */
export function errorsByField(problems: FieldProblem<string>[]) {
  if (problems.length === 0) return undefined

  return { fields: Object.fromEntries(problems.map((problem) => [problem.field, problem.message])) }
}

/** The first thing wrong with the field, once validation has run. */
export function fieldErrorOf(errors: unknown[]) {
  return errors.map(messageOf).find((message) => message !== undefined)
}

/**
 * The field a component sits in, as the props an answer takes. A component used inside `form.AppField` binds itself
 * with it, so a page says only how each answer looks.
 */
export function useBoundField<Value>() {
  const field = useFieldContext<Value>()

  return {
    name: field.name,
    value: field.state.value,
    onChange: field.handleChange,
    onBlur: field.handleBlur,
    error: fieldErrorOf(field.state.meta.errors),
  }
}
