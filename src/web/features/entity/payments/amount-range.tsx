import { ChevronDown } from 'lucide-react'
import { amountIn } from '@/domain/banking/transfers'
import { ACTIVE_FILTER } from '@/web/components/active-filter'
import { Button } from '@/web/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/web/components/popover'
import { TextField } from '@/web/components/text-field'
import { formatAmount } from '@/web/lib/money'
import { useToggle } from '@/web/lib/use-toggle'
import { cn } from '@/web/lib/utils'

/** In whole units, whatever the currency: 12.5 is 12.50 GBP or EUR. */
type Range = { min?: number; max?: number }

/** Typed and shown as pounds are, to two decimals. */
const wholeUnits = (typed: string) => {
  const pence = amountIn(typed, 'GBP')

  return pence === undefined ? undefined : pence / 100
}
const shown = (amount: number) => formatAmount(amount * 100, 'GBP')

/** The range as its button says it: both ends, one, or none. */
function rangeLabel({ min, max }: Range) {
  if (min !== undefined && max !== undefined) return `Amount: ${shown(min)} – ${shown(max)}`
  if (min !== undefined) return `Amount: from ${shown(min)}`
  if (max !== undefined) return `Amount: to ${shown(max)}`

  return 'Any amount'
}

interface AmountFieldProps {
  label: string
  amount: number | undefined
  onChange: (amount: number | undefined) => void
}

/** One end of the range. What isn't an amount filters nothing, and says so once the field is left. */
function AmountField({ label, amount, onChange }: AmountFieldProps) {
  const [invalid, error] = useToggle()

  function change(typed: string) {
    error.off()
    onChange(wholeUnits(typed))
  }

  // Uncontrolled, so a change to the address can't disturb an amount half typed.
  return (
    <TextField
      label={label}
      inputMode="decimal"
      autoComplete="off"
      defaultValue={amount}
      error={invalid ? 'Enter an amount, like 1,000.00' : undefined}
      onChange={(event) => change(event.target.value)}
      onBlur={(event) => error.set(Boolean(event.target.value.trim()) && wholeUnits(event.target.value) === undefined)}
    />
  )
}

interface AmountRangeProps extends Range {
  onChange: (change: Range) => void
}

/** A filter on the least and most a payment is for, either of which may be left open. */
export function AmountRange({ min, max, onChange }: AmountRangeProps) {
  const active = min !== undefined || max !== undefined

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="secondary" className={cn(active && ACTIVE_FILTER)} />}>
        {rangeLabel({ min, max })}
        <ChevronDown aria-hidden="true" className="size-3.5 text-ink-muted" />
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Amount" className="grid w-64 grid-cols-2 items-start gap-3 p-3">
        <AmountField label="Min" amount={min} onChange={(amount) => onChange({ min: amount })} />
        <AmountField label="Max" amount={max} onChange={(amount) => onChange({ max: amount })} />
      </PopoverContent>
    </Popover>
  )
}
