import { cn } from '@/lib/utils'
import { formatAmount, type Currency } from '@/lib/money'

export function Flag({ currency, className }: { currency: Currency; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(`flag-${currency.toLowerCase()} inline-block size-4 shrink-0 rounded-full ring-1 ring-line`, className)}
    />
  )
}

type MoneyProps = {
  /** Integer, minor units. Negative = debit. */
  amount: number
  currency: Currency
  /** Show "+" in success colour for credits (transactions). Off for balances. */
  signed?: boolean
  flag?: boolean
  className?: string
}

/** Amount, flag and ISO code. Always left to right, tabular figures. */
export function Money({ amount, currency, signed = false, flag = true, className }: MoneyProps) {
  return (
    <bdi
      dir="ltr"
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums',
        signed && amount > 0 && 'text-success',
        className,
      )}
    >
      {flag && <Flag currency={currency} />}
      {formatAmount(amount, currency, { signed })}
      <span className="text-caption font-medium text-ink-muted">{currency}</span>
    </bdi>
  )
}
