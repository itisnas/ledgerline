import { Check } from 'lucide-react'
import { useId } from 'react'
import { Currency } from '@/contract'
import { isSubAccount } from '@/domain/banking/sub-accounts'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { Input } from '@/web/components/input'
import { CurrencyFlag, NamedCurrency } from '@/web/components/money'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { RadioGroup, RadioGroupItem } from '@/web/components/ui/radio-group'
import { formatAmount } from '@/web/lib/money'
import { balanceIn, byId, ibanEnd, moneyText, type Choice, type Family } from './transfer-draft'

export function FromField({ own, currency }: { own: Choice[]; currency: Currency }) {
  const { value, onChange } = useBoundField<string>()
  const id = useId()
  const from = byId(own, value)

  return (
    <Field>
      <FieldLabel htmlFor={id}>From</FieldLabel>
      <Select value={value} onValueChange={(accountId) => accountId && onChange(accountId)}>
        <SelectTrigger id={id} className="w-full tabular-nums">
          <SelectValue>
            {from && (
              <span className="flex items-center gap-2">
                <CurrencyFlag currency={currency} />
                {`${from.account.name} · ${currency} · ${formatAmount(balanceIn(from.account, currency), currency)} available`}
              </span>
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {own.map(({ account, band }) => (
            <SelectItem key={account.id} value={account.id}>
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className={`account-band ${band}`} />
                {account.name}
                <span className="font-mono text-caption text-ink-muted">{ibanEnd(account)}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

interface ToGroupProps {
  title: string
  choices: Choice[]
  none: string
  nameOf: (choice: Choice) => string
}

/** One heading's accounts, or a line saying it has none (canvas: "No sub-accounts under Acme Corp"). */
function ToGroup({ title, choices, none, nameOf }: ToGroupProps) {
  const titleId = useId()

  return (
    <div role="group" aria-labelledby={titleId} className="flex flex-col">
      <span id={titleId} className="menu-label px-2.5 pt-1.5 pb-0.5">
        {title}
      </span>
      {choices.length === 0 && (
        <span className="flex min-h-8 items-center px-2.5 text-table text-ink-muted">{none}</span>
      )}
      {choices.map((choice) => (
        <label key={choice.account.id} className="choice-row group/choice">
          <RadioGroupItem
            value={choice.account.id}
            disabled={choice.refused !== undefined}
            className="absolute inset-0 size-full rounded-control opacity-0"
          />
          <span aria-hidden="true" className={`account-band ${choice.band}`} />
          <span className="flex-1">{nameOf(choice)}</span>
          {choice.refused ? (
            <span className="text-caption">{choice.refused}</span>
          ) : (
            <span className="font-mono text-caption text-ink-muted">{ibanEnd(choice.account)}</span>
          )}
          <Check
            aria-hidden="true"
            className="invisible size-3.5 text-primary-text group-has-data-checked/choice:visible"
          />
        </label>
      ))}
    </div>
  )
}

export function ToField({ family, fromAccountId }: { family: Family; fromAccountId: string }) {
  const { value, onChange, error } = useBoundField<string>()
  const id = useId()
  const { entity, own, related } = family

  return (
    <Field>
      <span id={`${id}-label`} className="text-table font-medium">
        To
      </span>
      <RadioGroup
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy(id, undefined, error)}
        aria-invalid={error ? true : undefined}
        value={value || null}
        onValueChange={(accountId) => onChange(String(accountId))}
        className="gap-1 rounded-card border border-line bg-raised p-1 aria-invalid:border-danger"
      >
        <ToGroup
          title="Your accounts"
          choices={own.filter(({ account }) => account.id !== fromAccountId)}
          none={`No other accounts in ${entity.name}`}
          nameOf={({ account }) => account.name}
        />
        <ToGroup
          title={isSubAccount(entity) ? 'Parent entity' : 'Sub-accounts'}
          choices={related}
          none={isSubAccount(entity) ? 'No parent accounts to transfer to' : `No sub-accounts under ${entity.name}`}
          nameOf={(choice) => `${choice.entity.name} · ${choice.account.name}`}
        />
      </RadioGroup>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

export function CurrencyField({ held }: { held: Currency[] }) {
  const { value, onChange, error } = useBoundField<Currency>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>Currency</FieldLabel>
      <Select value={value} onValueChange={(currency) => currency && onChange(Currency.parse(currency))}>
        <SelectTrigger
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, undefined, error)}
          className="w-full"
        >
          <SelectValue>
            <span className="flex items-center gap-2">
              <CurrencyFlag currency={value} />
              {value}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {held.map((currency) => (
            <SelectItem key={currency} value={currency}>
              <NamedCurrency currency={currency} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

export function AmountField({ currency, available }: { currency: Currency; available: number }) {
  const { name, value, onChange, onBlur, error } = useBoundField<string>()
  const id = useId()
  const help = `Available: ${moneyText(available, currency)}`

  return (
    <Field>
      <FieldLabel htmlFor={id}>Amount</FieldLabel>
      <div className="relative">
        <Input
          id={id}
          name={name}
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, help, error)}
          className="pe-12 tabular-nums"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 inset-e-2.5 flex items-center text-caption font-medium text-ink-muted"
        >
          {currency}
        </span>
      </div>
      <FieldDescription id={`${id}-help`} className="tabular-nums">
        {help}
      </FieldDescription>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}
