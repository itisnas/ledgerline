import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight } from 'lucide-react'
import { useId } from 'react'
import { Currency, endpoints, SimulateInbound, type AccountListing, type Transaction } from '@/contract'
import { isInactive } from '@/domain/banking/access'
import { amountIn } from '@/domain/banking/transfers'
import { apiClient } from '@/web/api/client'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { toastOnFailure } from '@/web/api/query-client'
import { queryKeys } from '@/web/api/query-keys'
import { Button } from '@/web/components/button'
import { Field, FieldLabel } from '@/web/components/field'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField, useBoundField } from '@/web/components/form-context'
import { NamedCurrency } from '@/web/components/money'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { formatWithSymbol } from '@/web/lib/money'
import { toast } from '@/web/lib/toast'
import { useToggle } from '@/web/lib/use-toggle'
import { ControlCard } from './control-card'

function AccountField({ accounts }: { accounts: AccountListing[] }) {
  const { value, onChange } = useBoundField<string>()
  const id = useId()
  const items = accounts.map((account) => ({ value: account.id, label: account.name }))

  return (
    <Field>
      <FieldLabel htmlFor={id}>Account</FieldLabel>
      <Select items={items} value={value} onValueChange={(accountId) => accountId && onChange(accountId)}>
        <SelectTrigger id={id} className="w-full">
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
    </Field>
  )
}

/** Any currency, held or not: one that isn't opens a balance of its own when the money lands. */
function CurrencyField() {
  const { value, onChange } = useBoundField<Currency>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>Currency</FieldLabel>
      <Select value={value} onValueChange={(currency) => currency && onChange(Currency.parse(currency))}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue>{(currency: Currency) => <NamedCurrency currency={currency} />}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Currency.options.map((currency) => (
            <SelectItem key={currency} value={currency}>
              <NamedCurrency currency={currency} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

/** The answers as the form holds them: an amount as typed. */
type InboundDraft = Omit<SimulateInbound, 'amount'> & { amount: string }

/** The payment the answers describe, by the API's own rule. */
const readDraft = (draft: InboundDraft) =>
  SimulateInbound.safeParse({ ...draft, amount: amountIn(draft.amount, draft.currency) })

function problemsIn(draft: InboundDraft) {
  const issues = readDraft(draft).error?.issues ?? []

  return errorsByField(issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message })))
}

interface InboundFormProps {
  accounts: AccountListing[]
  onDone: () => void
}

/** Filled in, so the presenter can pay in at once or change what matters to their story. */
function InboundForm({ accounts, onDone }: InboundFormProps) {
  const queryClient = useQueryClient()
  const [first] = accounts
  const received = ({ amount, currency, description }: Transaction) => {
    toast.success(`${formatWithSymbol(amount, currency)} received from ${description}`)
    onDone()

    // Its balance, its ledger, and everything that adds them up.
    return queryClient.invalidateQueries({ queryKey: queryKeys.entities.all })
  }
  const payIn = useMutation({
    mutationFn: (asked: SimulateInbound) => apiClient.send(endpoints.simulateInbound, asked),
    meta: toastOnFailure('We couldn’t simulate that payment. Try again.'),
    onSuccess: received,
  })

  const defaultValues: InboundDraft = {
    accountId: first.id,
    currency: first.currency,
    // No decimals, so it is good in a currency that has none.
    amount: '12,500',
    payer: 'Northwind Traders',
  }
  const form = useAppForm({
    defaultValues,
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ({ value }) => problemsIn(value) },
    onSubmit: ({ value }) => payIn.mutate(SimulateInbound.parse(readDraft(value).data)),
  })

  return (
    <form.AppForm>
      <form.Form className="grid grid-cols-2 items-start gap-3">
        <form.AppField name="accountId">{() => <AccountField accounts={accounts} />}</form.AppField>
        <form.AppField name="currency">{() => <CurrencyField />}</form.AppField>
        <form.AppField name="amount">
          {(field) => <field.TextField label="Amount" inputMode="decimal" autoComplete="off" />}
        </form.AppField>
        <form.AppField name="payer">{(field) => <field.TextField label="Payer" autoComplete="off" />}</form.AppField>
        <Button type="submit" size="sm" className="justify-self-start" loading={payIn.isPending}>
          {payIn.isPending ? 'Paying in…' : 'Pay in'}
        </Button>
      </form.Form>
    </form.AppForm>
  )
}

interface PaymentsControlProps {
  entityId: string
  onDone: () => void
}

/** "Payments and trades": money arriving from outside (spec: Demo controls). Only where a live account can take it. */
export function PaymentsControl({ entityId, onDone }: PaymentsControlProps) {
  const [open, form] = useToggle()
  const { data: entities = [] } = useQuery(entitiesQuery())
  const { data: accounts = [] } = useQuery(entityAccountsQuery(entityId))
  const entity = entities.find(({ id }) => id === entityId)
  if (!entity || isInactive(entity) || !accounts.length) return null

  return (
    <ControlCard icon={ArrowLeftRight} title="Payments and trades">
      <Button variant="secondary" size="sm" className="self-start" aria-expanded={open} onClick={form.toggle}>
        Simulate inbound payment
      </Button>
      {open && <InboundForm accounts={accounts} onDone={onDone} />}
    </ControlCard>
  )
}
