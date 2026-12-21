import { useId, type ComponentProps } from 'react'
import { Field, FieldLabel } from '@/components/field'
import { Input } from '@/components/input'

type TextFieldProps = ComponentProps<typeof Input> & { label: string }

export function TextField({ label, ...input }: TextFieldProps) {
  const id = useId()
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input id={id} {...input} />
    </Field>
  )
}
