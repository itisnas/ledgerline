import { Country } from '@/contract'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { Flag } from '@/web/components/flag'
import { useBoundField } from '@/web/components/form-context'
import { Input } from '@/web/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { fieldId } from './field-id'

interface HelpAndErrorProps {
  id: string
  help?: string
  error?: string
}

/** A field's help, and its error once there is one, each with the id the field's aria-describedby names. */
export function HelpAndError({ id, help, error }: HelpAndErrorProps) {
  return (
    <>
      {help && <FieldDescription id={`${id}-help`}>{help}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </>
  )
}

/** How a text answer looks: everything but its value, which a form field binds. */
interface TextAnswerLook {
  label: string
  help?: string
  /** For numbers and codes, e.g. a company number. */
  mono?: boolean
  type?: 'text' | 'url' | 'date' | 'number'
  /** Shown but not changed here, e.g. what came from Companies House. */
  readOnly?: boolean
  autoComplete?: string
  className?: string
}

interface TextAnswerProps extends TextAnswerLook {
  field: string
  error?: string
  value: string | undefined
  onChange: (value: string) => void
}

export function TextAnswer({
  field,
  label,
  help,
  error,
  value,
  onChange,
  mono,
  type = 'text',
  readOnly,
  autoComplete,
  className,
}: TextAnswerProps) {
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

/** A text answer bound to its form field, for use inside `form.AppField`. */
export function TextAnswerField(look: TextAnswerLook) {
  const { name, ...field } = useBoundField<string | undefined>()

  return <TextAnswer {...look} {...field} field={name} />
}

interface ChoiceFieldProps<Value extends string> {
  label: string
  options: readonly Value[]
  /** Each option in words. */
  labels: Record<Value, string>
}

/** One answer chosen from a list. */
export function ChoiceField<Value extends string>({ label, options, labels }: ChoiceFieldProps<Value>) {
  const { name, value, onChange, error } = useBoundField<Value | undefined>()
  const id = fieldId(name)

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={labels} value={value ?? null} onValueChange={(v) => v && onChange(v)}>
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, undefined, error)}
        >
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {labels[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <HelpAndError id={id} error={error} />
    </Field>
  )
}

const COUNTRY_ITEMS = Country.options.map((country) => ({ value: country, label: COUNTRIES[country].name }))

interface CountryFieldProps {
  label: string
  /** How each country reads in the list, e.g. its people: "British". The country's own name if not given. */
  nameOf?: (country: Country) => string
}

/** A country from the app's list, with its flag so it's found at a glance. */
export function CountryField({ label, nameOf = (country) => COUNTRIES[country].name }: CountryFieldProps) {
  const { name, value, onChange, error } = useBoundField<Country | undefined>()
  const id = fieldId(name)
  const named = (country: Country) => (
    <span className="flex items-center gap-2">
      <Flag flag={COUNTRIES[country].flag} />
      {nameOf(country)}
    </span>
  )

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        items={COUNTRY_ITEMS}
        value={value ?? null}
        onValueChange={(country) => country && onChange(Country.parse(country))}
      >
        <SelectTrigger
          id={id}
          className="w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, undefined, error)}
        >
          <SelectValue>
            {(country: Country | null) =>
              country ? named(country) : <span className="text-ink-muted">Choose one</span>
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Country.options.map((country) => (
            <SelectItem key={country} value={country}>
              {named(country)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <HelpAndError id={id} error={error} />
    </Field>
  )
}
