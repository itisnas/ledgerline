import { describedBy } from '@/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/field'
import { Input } from '@/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/select'
import { fieldId } from './field-id'


export function HelpAndError({ id, help, error }: { id: string; help?: string; error?: string }) {
  return (
    <>
      {help && <FieldDescription id={`${id}-help`}>{help}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </>
  )
}

type TextAnswerProps = {
  field: string
  label: string
  help?: string
  error?: string
  value: string | undefined
  onChange: (value: string) => void
  /** For numbers and codes, e.g. a company number. */
  mono?: boolean
  type?: 'text' | 'url' | 'date'
  /** Shown but not changed here, e.g. what came from Companies House. */
  readOnly?: boolean
  autoComplete?: string
  className?: string
}

export function TextAnswer({ field, label, help, error, value, onChange, mono, type = 'text', readOnly, autoComplete, className }: TextAnswerProps) {
  const id = fieldId(field)
  return (
    <Field className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        readOnly={readOnly}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
        className={mono ? 'font-mono' : undefined}
      />
      <HelpAndError id={id} help={help} error={error} />
    </Field>
  )
}

type ChoiceFieldProps = {
  field: string
  label: string
  options: readonly string[]
  value: string | undefined
  onChange: (value: string) => void
  error?: string
}

export function ChoiceField({ field, label, options, value, onChange, error }: ChoiceFieldProps) {
  const id = fieldId(field)
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={options.map((option) => ({ value: option, label: option }))} value={value ?? null} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, undefined, error)}>
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <HelpAndError id={id} error={error} />
    </Field>
  )
}
