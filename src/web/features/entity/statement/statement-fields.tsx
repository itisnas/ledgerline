import { useId } from 'react'
import { z } from 'zod'
import { Checkbox } from '@/web/components/checkbox'
import { useBoundField } from '@/web/components/form-context'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'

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
