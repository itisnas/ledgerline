import { useId, type ReactNode } from 'react'
import { z } from 'zod'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'

type ChoiceFieldProps = { label: string; items: { value: string; label: ReactNode }[]; help?: string }

/** One choice from a list; its help is read out when a choice changes it. */
export function ChoiceField({ label, items, help }: ChoiceFieldProps) {
  const { value, onChange } = useBoundField<string>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(choice) => choice && onChange(choice)}>
        <SelectTrigger id={id} className="w-full" aria-describedby={describedBy(id, help, undefined)}>
          <SelectValue />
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
    </Field>
  )
}

export function AllCurrenciesField({ count }: { count: number }) {
  const { value, onChange } = useBoundField<boolean>()

  return (
    <label className="flex cursor-pointer items-center gap-2 text-table">
      <Checkbox checked={value} onCheckedChange={onChange} />
      {`All ${count} currencies in one statement`}
    </label>
  )
}

const StatementFormat = z.enum(['pdf', 'csv'])
export type StatementFormat = z.infer<typeof StatementFormat>

export function FormatField() {
  const { value, onChange } = useBoundField<StatementFormat>()
  const id = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-table font-medium">
        Format
      </span>
      <RadioCards
        aria-labelledby={id}
        value={value}
        onValueChange={(format) => onChange(StatementFormat.parse(format))}
        className="gap-2"
      >
        <RadioCard value="pdf" title="PDF" description="For your records and auditors" />
        <RadioCard value="csv" title="CSV" description="For reconciliation in your ledger" />
      </RadioCards>
    </div>
  )
}
