import { useQueryErrorResetBoundary, useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Check, Clock } from 'lucide-react'
import { useId, useRef, type RefObject } from 'react'
import { Currency, InternalTransfer, REFERENCE_MAX, type AccountListing, type Entity } from '@/contract'
import { access, MAKE_PAYMENTS } from '@/domain/banking/access'
import { amountIn, sentLine, transferProblem, transferRelatives } from '@/domain/banking/transfers'
import { entitiesQuery, entityAccountsQuery, useCachedSummary } from '@/web/api/entities'
import { Button } from '@/web/components/button'
import { describedBy } from '@/web/components/described-by'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/web/components/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField, useBoundField, useStore } from '@/web/components/form-context'
import { Input } from '@/web/components/input'
import { CurrencyFlag, NamedCurrency } from '@/web/components/money'
import { Panel, Skeleton } from '@/web/components/panel'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { RadioGroup, RadioGroupItem } from '@/web/components/ui/radio-group'
import { formatAmount } from '@/web/lib/money'
import { times } from '@/web/lib/utils'
import { bandOf } from './account-bands'
import { useTransfers } from './transfers'

/** An account a transfer could use, and why the user can't pay into it, if they can't. */
type Choice = { entity: Entity; account: AccountListing; band: string; refused?: string }

/** Everything the form offers: the open entity's accounts, and its parent's or its sub-accounts'. */
type Family = { entity: Entity; own: Choice[]; related: Choice[] }

function choicesOf(entity: Entity, accounts: AccountListing[]): Choice[] {
  const answer = access(entity, MAKE_PAYMENTS)
  const refused = answer.kind === 'allowed' ? undefined : answer.reason

  return accounts.map((account, index) => ({ entity, account, band: bandOf(index), refused }))
}

/** The accounts the open entity can transfer between. */
function useFamily(entityId: string): Family {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  const holders = [entity, ...transferRelatives(entity, entities)]
  const lists = useSuspenseQueries({ queries: holders.map((holder) => entityAccountsQuery(holder.id)) })
  const [own = [], ...related] = lists.map(({ data }, index) => choicesOf(holders[index], data))

  return { entity, own, related: related.flat() }
}

/** The answers as the form holds them: an amount as typed, and nowhere to send it at first. */
type TransferDraft = Omit<InternalTransfer, 'amount'> & { amount: string }

const byId = (choices: Choice[], accountId: string | undefined) =>
  choices.find(({ account }) => account.id === accountId)

/** The transfer the answers describe and its two ends, or what is wrong with them: the server's own rules. */
function readDraft(draft: TransferDraft, choices: Choice[]) {
  const transfer = InternalTransfer.safeParse({ ...draft, amount: amountIn(draft.amount, draft.currency) })
  if (!transfer.success) {
    const problems = transfer.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message }))

    return { problems }
  }

  const from = byId(choices, draft.fromAccountId)
  const to = byId(choices, draft.toAccountId)
  if (!from || !to) throw new Error('A transfer names an account the form doesn’t offer')

  const problem = transferProblem(transfer.data, from, to)

  return problem ? { problems: [problem] } : { problems: [], ready: { transfer: transfer.data, from, to } }
}

const ibanEnd = (account: AccountListing) => `…${account.iban.slice(-7)}`

const balanceIn = (account: AccountListing, currency: Currency) =>
  account.balances.find((balance) => balance.currency === currency)?.amount ?? 0

const moneyText = (amount: number, currency: Currency) => `${formatAmount(amount, currency)} ${currency}`

function FromField({ own, currency }: { own: Choice[]; currency: Currency }) {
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

type ToGroupProps = { title: string; choices: Choice[]; none: string; nameOf: (choice: Choice) => string }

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

function ToField({ family, fromAccountId }: { family: Family; fromAccountId: string }) {
  const { value, onChange, error } = useBoundField<string>()
  const id = useId()
  const { entity, own, related } = family
  const isSubAccount = entity.parentId !== undefined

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
          title={isSubAccount ? 'Parent entity' : 'Sub-accounts'}
          choices={related}
          none={isSubAccount ? 'No parent accounts to transfer to' : `No sub-accounts under ${entity.name}`}
          nameOf={(choice) => `${choice.entity.name} · ${choice.account.name}`}
        />
      </RadioGroup>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

function CurrencyField({ held }: { held: Currency[] }) {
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

function AmountField({ currency, available }: { currency: Currency; available: number }) {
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

type TransferFormProps = {
  entityId: string
  /** The account the dialog was opened on, if it was. */
  accountId?: string
  onSent: () => void
}

function TransferForm({ entityId, accountId, onSent }: TransferFormProps) {
  const family = useFamily(entityId)
  const transfers = useTransfers()
  const navigate = useNavigate()
  const choices = [...family.own, ...family.related]
  const sentRef = useRef(false)
  const first = byId(family.own, accountId) ?? family.own[0]

  const form = useAppForm({
    defaultValues: {
      fromAccountId: first.account.id,
      toAccountId: '',
      currency: first.account.currency,
      amount: '',
      reference: '',
    },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ({ value }) => errorsByField(readDraft(value, choices).problems) },
    onSubmit: ({ value }) => {
      // The dialog takes a moment to fade out, when a second click would move the money again.
      if (sentRef.current) return

      const { ready } = readDraft(value, choices)
      if (!ready) throw new Error('A transfer that failed its checks was submitted')

      const { transfer, from, to } = ready
      const id = crypto.randomUUID()
      const line = sentLine(transfer, from, to, { id, at: new Date().toISOString() })

      sentRef.current = true
      void transfers.insert({ id, asked: transfer, line })
      onSent()
      // The sending account's page is where the transfer shows while it saves, and stays if it fails (user decision).
      if (from.account.id !== accountId) {
        void navigate({
          to: '/entities/$entityId/accounts/$accountId',
          params: { entityId, accountId: from.account.id },
        })
      }
    },
  })

  const { fromAccountId, currency, amount, reference } = useStore(form.store, (state) => state.values)
  const from = byId(family.own, fromAccountId) ?? first
  const sending = amountIn(amount, currency)

  /** What the new sender can't do is dropped: a currency it doesn't hold, and itself as the receiver. */
  const onSenderChange = ({ value: senderId }: { value: string }) => {
    const sender = byId(family.own, senderId)
    if (sender && !sender.account.balances.some((balance) => balance.currency === currency)) {
      form.setFieldValue('currency', sender.account.currency)
    }
    if (form.getFieldValue('toAccountId') === senderId) form.setFieldValue('toAccountId', '')
  }

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-3.5">
        <form.AppField name="fromAccountId" listeners={{ onChange: onSenderChange }}>
          {() => <FromField own={family.own} currency={currency} />}
        </form.AppField>
        <form.AppField name="toAccountId">
          {() => <ToField family={family} fromAccountId={fromAccountId} />}
        </form.AppField>
        <div className="grid grid-cols-2 items-start gap-4">
          <form.AppField name="currency">
            {() => <CurrencyField held={from.account.balances.map((balance) => balance.currency)} />}
          </form.AppField>
          <form.AppField name="amount">
            {() => <AmountField currency={currency} available={balanceIn(from.account, currency)} />}
          </form.AppField>
        </div>
        <form.AppField name="reference">
          {(field) => (
            <field.TextField
              label="Reference"
              help={`Only your team sees this. ${reference.trim().length} of ${REFERENCE_MAX} characters.`}
            />
          )}
        </form.AppField>
        <p className="info-banner">
          <Clock aria-hidden="true" className="size-4.5 shrink-0 text-info" />
          Transfers between your accounts are instant and free.
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" variant="primary">
            {sending ? `Transfer ${moneyText(sending, currency)}` : 'Transfer'}
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

/** A field's label and control, then its help if it has any. */
function FieldSkeleton({ help = false }: { help?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Skeleton className="my-1 h-3 w-20" />
      <Skeleton className="h-8 w-full rounded-control" />
      {help && <Skeleton className="my-0.5 h-3 w-44" />}
    </div>
  )
}

/** The form while its accounts load: a line in To for each account the entity's summary counts, or for having none. */
function TransferSkeleton({ entityId }: { entityId: string }) {
  const summary = useCachedSummary(entityId)
  const others = Math.max(1, (summary?.accounts ?? 1) - 1)
  const related = Math.max(1, summary?.relatedAccounts ?? 0)

  return (
    <div aria-hidden="true" className="flex flex-col gap-3.5">
      <FieldSkeleton />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="my-1 h-3 w-8" />
        <div className="flex flex-col gap-1 rounded-card border border-line p-1">
          {[others, related].map((rows, group) => (
            <div key={group} className="flex flex-col">
              <span className="menu-label px-2.5 pt-1.5 pb-0.5">
                <Skeleton className="inline-block h-2.5 w-20" />
              </span>
              {times(rows).map((row) => (
                <span key={row} className="flex min-h-8 items-center px-2.5">
                  <Skeleton className="h-3 w-40" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FieldSkeleton />
        <FieldSkeleton help />
      </div>
      <FieldSkeleton help />
      <Skeleton className="h-10 w-full rounded-control" />
      <Skeleton className="mt-1 h-8 w-48 self-end rounded-control" />
    </div>
  )
}

type TransferDialogProps = {
  entityId: string
  /** Left out where no account is open, e.g. on the dashboard. */
  accountId?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Where focus goes on closing, when what opened the dialog is gone by then, e.g. a menu's item. */
  finalFocus?: RefObject<HTMLButtonElement | null>
}

/** Money between the entity's own accounts, or with its parent or sub-accounts: instant (canvas AccountTransfer). */
export function TransferDialog({ entityId, accountId, open, onOpenChange, finalFocus }: TransferDialogProps) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="gap-3.5 overflow-y-auto p-5 sm:max-w-150">
        <DialogTitle className="pe-10">Internal transfer</DialogTitle>
        <Panel
          className="overflow-visible rounded-none border-0 bg-transparent shadow-none"
          skeleton={<TransferSkeleton entityId={entityId} />}
          what="the accounts"
          onRetry={reset}
        >
          <TransferForm entityId={entityId} accountId={accountId} onSent={() => onOpenChange(false)} />
        </Panel>
      </DialogContent>
    </Dialog>
  )
}
