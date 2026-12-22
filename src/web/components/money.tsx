import { cn } from '@/web/lib/utils'
import type { Currency } from '@/contract'
import { Flag } from '@/web/components/flag'
import { currencyFlag, formatAmount } from '@/web/lib/money'

export function CurrencyFlag({ currency, className }: { currency: Currency; className?: string }) {
  return <Flag flag={currencyFlag(currency)} className={className} />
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

/** Amount, flag and ISO code, in tabular figures. */
export function Money({ amount, currency, signed = false, flag = true, className }: MoneyProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums',
        signed && amount > 0 && 'text-success',
        className,
      )}
    >
      {flag && <CurrencyFlag currency={currency} />}
      {formatAmount(amount, currency, { signed })}
      <span className="text-caption font-medium text-ink-muted">{currency}</span>
    </span>
  )
}
