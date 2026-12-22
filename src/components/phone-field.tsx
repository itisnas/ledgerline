import { describedBy } from '@/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/field'
import { Input } from '@/components/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/select'
import { DIALLING_CODES } from '@/lib/countries'
import { cn } from '@/lib/utils'

/** A country's flag, drawn in CSS. Decorative: the code or name beside it says which. */
export function Flag({ flag, className }: { flag: string | undefined; className?: string }) {
  return <span aria-hidden="true" className={cn('size-4 shrink-0 rounded-full ring-1 ring-line', flag, className)} />
}

/** A flag and its code; the list adds the country, the closed box (104px on the boards) has room for the code only. */
function DiallingCode({ code, withCountry = false }: { code: string; withCountry?: boolean }) {
  const option = DIALLING_CODES.find((candidate) => candidate.value === code)
  return (
    <>
      <Flag flag={option?.flag} />
      {withCountry ? option?.label : code}
    </>
  )
}

type PhoneFieldProps = {
  id: string
  label: string
  help?: string
  error?: string
  code: string
  onCode: (code: string) => void
  number: string
  onNumber: (number: string) => void
  autoComplete: string
  required?: boolean
}

/** A dialling code and a number, under one label. */
export function PhoneField({ id, label, help, error, code, onCode, number, onNumber, autoComplete, required }: PhoneFieldProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex gap-2">
        <Select items={DIALLING_CODES} value={code} onValueChange={(next) => next && onCode(next)}>
          <SelectTrigger aria-label="Country code" className="w-26 shrink-0">
            <SelectValue>{(value: string) => <DiallingCode code={value} />}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {DIALLING_CODES.map(({ value }) => (
              <SelectItem key={value} value={value}>
                <DiallingCode code={value} withCountry />
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          id={id}
          type="tel"
          autoComplete={autoComplete}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
          value={number}
          onChange={(e) => onNumber(e.target.value)}
        />
      </div>
      {help && <FieldDescription id={`${id}-help`}>{help}</FieldDescription>}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}
