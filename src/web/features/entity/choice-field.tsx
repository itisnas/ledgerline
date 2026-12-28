import { useId, type ReactNode } from 'react'
import { Currency } from '@/contract'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { NamedCurrency } from '@/web/components/money'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'

interface ChoiceFieldProps {
  label: string
  items: { value: string; label: ReactNode }[]
  help?: string
  /** What it shows in place of the answer, where the form works the choice out until one is made. */
  shown?: string
}

/** One choice from a list, which may start with none made; its help is read out when a choice changes it. */
export function ChoiceField({ label, items, help, shown }: ChoiceFieldProps) {
  const { name, value, onChange, error } = useBoundField<string | undefined>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={shown ?? value ?? null} onValueChange={(choice) => choice && onChange(choice)}>
        <SelectTrigger
          id={id}
          name={name}
          className="w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
        >
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {help && (
        <FieldDescription id={`${id}-help`} aria-live="polite">
          {help}
        </FieldDescription>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

const CURRENCY_ITEMS = Currency.options.map((currency) => ({
  value: currency,
  label: <NamedCurrency currency={currency} />,
}))

/** The currency a requested account opens in: any the app has. */
export function DefaultCurrencyField({ help }: { help?: string }) {
  return <ChoiceField label="Default currency" items={CURRENCY_ITEMS} help={help} />
}
