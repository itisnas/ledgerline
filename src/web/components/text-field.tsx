import { useId, type ComponentProps } from 'react'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldError, FieldLabel } from '@/web/components/field'
import { Input } from '@/web/components/input'

type TextFieldProps = ComponentProps<typeof Input> & { label: string; error?: string }

export function TextField({ label, error, ...input }: TextFieldProps) {
  const id = useId()

  return (
    <Field data-invalid={error ? true : undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, undefined, error)}
        {...input}
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}
