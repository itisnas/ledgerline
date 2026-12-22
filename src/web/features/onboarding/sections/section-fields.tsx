import { Country } from '@/contract'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { Flag } from '@/web/components/flag'
import { Input } from '@/web/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { COUNTRIES } from '@/domain/countries'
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
  type?: 'text' | 'url' | 'date' | 'number'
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

type CountryFieldProps = {
  field: string
  label: string
  value: Country | undefined
  onChange: (country: Country) => void
  error: string | undefined
  /** How each country reads in the list, e.g. its people: "British". The country's own name if not given. */
  nameOf?: (country: Country) => string
}

const COUNTRY_ITEMS = Country.options.map((country) => ({ value: country, label: country }))

/** A country from the app's list, with its flag so it's found at a glance. */
export function CountryField({ field, label, value, onChange, error, nameOf = (country) => country }: CountryFieldProps) {
  const id = fieldId(field)
  const named = (country: Country) => (
    <span className="flex items-center gap-2">
      <Flag flag={COUNTRIES[country].flag} />
      {nameOf(country)}
    </span>
  )

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={COUNTRY_ITEMS} value={value ?? null} onValueChange={(country) => country && onChange(Country.parse(country))}>
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, undefined, error)}>
          <SelectValue>{(country: Country | null) => (country ? named(country) : <span className="text-ink-muted">Choose one</span>)}</SelectValue>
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
