// oxlint-disable-next-line no-restricted-imports -- this is the wrapper
import { createFormHook, revalidateLogic } from '@tanstack/react-form'
import { fieldContext, formContext } from '@/web/components/form-context'
import { Form, FormCodeField, FormTextareaField, FormTextField, SubmitButton } from '@/web/components/form-parts'

/**
 * Every form is a TanStack Form (spec: stack), built with this hook so its fields and submit button come bound.
 * Validation runs on the first submit, then again on every change, so a fixed field clears at once.
 */
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField: FormTextField, TextareaField: FormTextareaField, CodeField: FormCodeField },
  formComponents: { Form, SubmitButton },
})

/** When a form validates: first on submit, then as the user fixes what it found. */
export const VALIDATE_AFTER_SUBMIT = revalidateLogic()
