import { useSuspenseQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useRef } from 'react'
import type { AccountListing, Currency } from '@/contract'
import { statementMonths, statementOf, ukMonth, type CurrencyStatement } from '@/domain/banking/statements'
import { entityAccountsQuery } from '@/web/api/entities'
import { Button } from '@/web/components/button'
import { DialogClose } from '@/web/components/dialog'
import { useAppForm } from '@/web/components/form'
import { useStore } from '@/web/components/form-context'
import { downloadCsv } from '@/web/lib/csv'
import { formatMonth, maskedIban, plural } from '@/web/lib/format'
import { accountOf, transactionsQuery } from '../api'
import { ChoiceField } from '../choice-field'
import { CurrencyField } from '../transfer/transfer-fields'
import { statementCsv } from './statement-csv'
import { AllCurrenciesField, FormatField, type StatementFormat } from './statement-fields'
import { statementName } from './statement-name'
import type { StatementPaperProps } from './statement-paper'

const accountItem = ({ id, name, iban }: AccountListing) => ({
  value: id,
  label: (
    <span>
      {name} · <span className="font-mono">{maskedIban(iban)}</span>
    </span>
  ),
})

/** What the statement holds; none while the ledger and the balances catch up with each other. */
function contentsOf(statement: CurrencyStatement[] | undefined) {
  if (!statement) return 'Updating the balances…'

  const lines = statement.flatMap((currency) => currency.lines).length
  if (lines === 0) return 'No transactions: the statement has only balances.'

  return `${plural(lines, 'transaction')}.`
}

const isThisMonth = (month: string) => month === ukMonth(new Date())

const monthLabel = (month: string) => (isThisMonth(month) ? `${formatMonth(month)} (so far)` : formatMonth(month))

type Answers = {
  accountId: string
  month: string
  format: StatementFormat
  allCurrencies: boolean
  currency: Currency
}

interface StatementFormProps {
  entityId: string
  /** The account the dialog was opened on. */
  accountId: string
  /** Prints the statement, under the name its PDF takes. */
  onPrint: (paper: StatementPaperProps, name: string) => void
  onSaved: () => void
}

export function StatementForm({ entityId, accountId: openedOn, onPrint, onSaved }: StatementFormProps) {
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))
  const { data: transactions } = useSuspenseQuery(transactionsQuery(entityId))

  const submittedRef = useRef(false)

  const monthsOf = (accountId: string) => statementMonths(transactions, accountId, new Date())

  /** The last full month, as a statement usually is; this one in an account that has no other. */
  const usualMonth = (accountId: string) => {
    const [thisMonth, lastMonth = thisMonth] = monthsOf(accountId)

    return lastMonth
  }

  const statementFor = ({ accountId, month, allCurrencies, currency }: Answers) =>
    statementOf(transactions, accountOf(accounts, accountId), month, allCurrencies ? undefined : currency)

  const defaultValues: Answers = {
    accountId: openedOn,
    month: usualMonth(openedOn),
    format: 'pdf',
    allCurrencies: true,
    currency: accountOf(accounts, openedOn).currency,
  }

  const form = useAppForm({
    defaultValues,
    onSubmit: ({ value }) => {
      const statement = statementFor(value)
      // The dialog takes a moment to fade out, when a second click would save or print it again.
      if (!statement || submittedRef.current) return

      const account = accountOf(accounts, value.accountId)
      const name = statementName({
        account: account.name,
        month: value.month,
        currency: value.allCurrencies ? undefined : value.currency,
        soFar: isThisMonth(value.month),
      })
      submittedRef.current = true
      if (value.format === 'pdf') {
        const issuedAt = new Date().toISOString()

        return onPrint({ account, month: monthLabel(value.month), issuedAt, statement }, name)
      }

      downloadCsv(`${name}.csv`, statementCsv(statement, account.name))
      onSaved()
    },
  })

  const answers = useStore(form.store, (state) => state.values)
  const account = accountOf(accounts, answers.accountId)
  const held = account.balances.map((balance) => balance.currency)
  const statement = statementFor(answers)

  /** What the new account doesn't have is dropped: a month before its first transaction, a currency it doesn't hold. */
  const onAccountChange = ({ value: accountId }: { value: string }) => {
    const chosen = accountOf(accounts, accountId)
    if (!monthsOf(accountId).includes(form.getFieldValue('month'))) form.setFieldValue('month', usualMonth(accountId))
    if (!chosen.balances.some((balance) => balance.currency === form.getFieldValue('currency'))) {
      form.setFieldValue('currency', chosen.currency)
    }
    if (chosen.balances.length === 1) form.setFieldValue('allCurrencies', true)
  }

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-3.5">
        <form.AppField name="accountId" listeners={{ onChange: onAccountChange }}>
          {() => <ChoiceField label="Account" items={accounts.map(accountItem)} />}
        </form.AppField>
        <form.AppField name="month">
          {() => (
            <ChoiceField
              label="Month"
              items={monthsOf(account.id).map((month) => ({ value: month, label: monthLabel(month) }))}
              help={contentsOf(statement)}
            />
          )}
        </form.AppField>
        <form.AppField name="format">{() => <FormatField />}</form.AppField>
        {held.length > 1 && (
          <form.AppField name="allCurrencies">{() => <AllCurrenciesField count={held.length} />}</form.AppField>
        )}
        {!answers.allCurrencies && <form.AppField name="currency">{() => <CurrencyField held={held} />}</form.AppField>}
        <div className="mt-1 flex justify-end gap-2">
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" variant="primary" disabled={!statement}>
            <Download aria-hidden="true" className="size-4" />
            Download
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
