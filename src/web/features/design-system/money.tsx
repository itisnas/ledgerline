import { Currency } from '@/contract'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag, Money } from '@/web/components/money'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

export function MoneySection() {
  return (
    <Section n="07" title="Money and copy" note="Lucide icons at 18px. Flags and avatars carry a 1px line ring.">
      <div className="grid grid-cols-3 gap-4">
        <div className={cn(CARD, 'flex flex-col gap-2.5 p-4')}>
          <span className={LABEL}>Money</span>
          <Money amount={1250000} currency="GBP" />
          <Money amount={210000} currency="EUR" />
          <Money amount={1523800} currency="JPY" />
          <Money amount={420000} currency="USD" signed />
          <Money amount={-111111} currency="GBP" signed />
        </div>
        <div className={cn(CARD, 'flex flex-col gap-2.5 p-4')}>
          <span className={LABEL}>Flags (15 currencies)</span>
          <div className="grid grid-cols-5 gap-x-1 gap-y-2">
            {Currency.options.map((currency) => (
              <span key={currency} className="flex items-center gap-1.25 text-caption font-medium text-ink-muted">
                <CurrencyFlag currency={currency} />
                {currency}
              </span>
            ))}
          </div>
        </div>
        <div className={cn(CARD, 'flex flex-col gap-2.5 p-4')}>
          <span className={LABEL}>CopyField</span>
          <CopyField label="IBAN" value="GB29 LDGR 4012 3456 7890 12" />
          <CopyField label="SWIFT/BIC" value="LDGRGB2L" />
          <span className="text-caption text-ink-muted">Click copies; the icon becomes a check for 1.5s.</span>
        </div>
      </div>
    </Section>
  )
}
