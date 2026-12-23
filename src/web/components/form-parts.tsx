import { useStore } from '@tanstack/react-form'
import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/web/components/button'
import type { Size } from '@/web/components/button-variants'
import { CodeInput } from '@/web/components/code-input'
import { useBoundField, useFieldContext, useFormContext } from '@/web/components/form-context'
import { TextField } from '@/web/components/text-field'

/** Whether the form these parts sit in is sending. */
function useSubmitting() {
  const form = useFormContext()

  return useStore(form.store, (state) => state.isSubmitting)
}

type FormTextFieldProps = ComponentProps<typeof TextField>

/** A text field bound to its form field: its value, and the error zod found in it. */
export function FormTextField(props: FormTextFieldProps) {
  const field = useBoundField<string>()

  return <TextField {...props} {...field} onChange={(event) => field.onChange(event.target.value)} />
}

/** A six-digit code bound to its form field. The form submits itself once the sixth digit is in. */
export function FormCodeField({ label, disabled = false }: { label: string; disabled?: boolean }) {
  const field = useFieldContext<string>()
  const form = useFormContext()
  const submitting = useSubmitting()

  return (
    <CodeInput
      label={label}
      onChange={field.handleChange}
      onComplete={() => void form.handleSubmit()}
      disabled={disabled || submitting}
    />
  )
}

type SubmitButtonProps = {
  children: ReactNode
  busy: ReactNode
  /** Large on the auth pages, the default in drawers. */
  size?: Size
  disabled?: boolean
  /** Busy too while the same request is sent from outside the form, e.g. a demo sign-in. */
  pending?: boolean
}

/** The form's submit button: it shows its busy words and spinner while the form is submitting. */
export function SubmitButton({ children, busy, size = 'lg', disabled, pending = false }: SubmitButtonProps) {
  const submitting = useSubmitting() || pending

  return (
    <Button type="submit" size={size} loading={submitting} disabled={disabled}>
      {submitting ? busy : children}
    </Button>
  )
}

/** The form element: submitting runs the form's validation and then its onSubmit. zod speaks, not the browser. */
export function Form({ className, children }: { className?: string; children: ReactNode }) {
  const form = useFormContext()

  return (
    <form
      noValidate
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      {children}
    </form>
  )
}
