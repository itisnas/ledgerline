import { useId, type ComponentProps, type ReactNode } from 'react'
import { Button } from '@/web/components/button'
import type { Size } from '@/web/components/button-variants'
import { CodeInput } from '@/web/components/code-input'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField, useFieldContext, useFormContext, useStore } from '@/web/components/form-context'
import { TextField } from '@/web/components/text-field'
import { Textarea } from '@/web/components/textarea'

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

interface FormTextareaFieldProps {
  label: string
  /** Said after the label, in muted text: "Note · required". */
  needed?: 'required' | 'optional'
  help?: string
  className?: string
  /** Takes the focus as it appears, where a button has just asked for it. */
  autoFocus?: boolean
}

/** A few lines of free text bound to its form field, with its help and the error zod found in it. */
export function FormTextareaField({ label, needed, help, className, autoFocus }: FormTextareaFieldProps) {
  const { value, onChange, error } = useBoundField<string>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {label} {needed && <span className="font-normal text-ink-muted">· {needed}</span>}
      </FieldLabel>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={className}
        autoFocus={autoFocus}
      />
      {help && <FieldDescription id={`${id}-help`}>{help}</FieldDescription>}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  )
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

interface SubmitButtonProps {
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

interface FormProps {
  id?: string
  className?: string
  children: ReactNode
}

/**
 * The form element: submitting runs the form's validation and then its onSubmit. zod speaks, not the browser. Its
 * `id` lets a submit button outside it, e.g. in a sheet's footer, send it.
 */
export function Form({ id, className, children }: FormProps) {
  const form = useFormContext()

  return (
    <form
      id={id}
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
