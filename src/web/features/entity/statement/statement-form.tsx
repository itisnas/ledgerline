import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useDeferredValue, useRef } from 'react'
import type { AccountListing, Currency, CurrencyStatement, Statement, StatementListing } from '@/contract'
import { entityAccountsQuery } from '@/web/api/entities'
import { Button } from '@/web/components/button'
import { DialogClose } from '@/web/components/dialog'
import { useAppForm } from '@/web/components/form'
import { useStore } from '@/web/components/form-context'
import { downloadCsv } from '@/web/lib/csv'
import { formatMonth, maskedIban, plural } from '@/web/lib/format'
import { accountOf, statementQuery, statementsQuery } from '../api'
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

function contentsOf(currencies: CurrencyStatement[]) {
  const lines = currencies.flatMap((currency) => currency.lines).length
  if (lines === 0) return 'No transactions: the statement has only balances.'

  return `${plural(lines, 'transaction')}.`
}

const monthLabel = ({ month, complete }: StatementListing) => `${formatMonth(month)}${complete ? '' : ' (so far)'}`

/**
 * The month chosen, if the account has it; until then the last full one, as a statement usually is, or this one in an
 * account that has no other.
 */
function monthIn(statements: StatementListing[], chosen?: string) {
  const [thisMonth, lastMonth = thisMonth] = statements
  const { month } = statements.find((statement) => statement.month === chosen) ?? lastMonth

  return month
}

type Answers = {
  accountId: string
  /** None until one is chosen. */
  month?: string
  format: StatementFormat
  allCurrencies: boolean
  currency: Currency
}

const currenciesIn = (statement: Statement, { allCurrencies, currency: only }: Answers) =>
  statement.currencies.filter(({ currency }) => allCurrencies || currency === only)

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
  const queryClient = useQueryClient()
  const submittedRef = useRef(false)

  /** The statement the answers ask for: here already, and up to date, as Download waits for it. */
  async function statementFor({ accountId, month }: Answers) {
    const statements = await queryClient.ensureQueryData(statementsQuery(entityId, accountId))

    return queryClient.ensureQueryData(statementQuery(entityId, accountId, monthIn(statements, month)))
  }

  const defaultValues: Answers = {
    accountId: openedOn,
    format: 'pdf',
    allCurrencies: true,
    currency: accountOf(accounts, openedOn).currency,
  }

  const form = useAppForm({
    defaultValues,
    onSubmit: async ({ value }) => {
      const statement = await statementFor(value)
      // The dialog takes a moment to fade out, when a second click would save or print it again.
      if (submittedRef.current) return

      const currencies = currenciesIn(statement, value)
      const account = accountOf(accounts, value.accountId)
      const name = statementName({
        account: account.name,
        month: statement.month,
        currency: value.allCurrencies ? undefined : value.currency,
        soFar: !statement.complete,
      })
      submittedRef.current = true
      if (value.format === 'pdf') {
        const issuedAt = new Date().toISOString()

        return onPrint({ account, month: monthLabel(statement), issuedAt, currencies }, name)
      }

      downloadCsv(`${name}.csv`, statementCsv(currencies, account.name))
      onSaved()
    },
  })

  const answers = useStore(form.store, (state) => state.values)
  const account = accountOf(accounts, answers.accountId)
  const held = account.balances.map((balance) => balance.currency)

  // The answers the API has answered: the form stays as it is while it gets another account's months, or another month.
  const answered = useDeferredValue(answers)
  const listing = useSuspenseQuery(statementsQuery(entityId, answered.accountId))
  const statements = listing.data
  const month = monthIn(statements, answered.month)
  const answer = useSuspenseQuery(statementQuery(entityId, answered.accountId, month))
  const statement = answer.data

  // One kept from before a transfer lacks it, so it is never offered: not while the new one comes, nor if that fails.
  const refreshing = listing.isFetching || answer.isFetching
  const failure = listing.error ?? answer.error
  if (failure && !refreshing) throw failure

  const loading = refreshing || answered.accountId !== answers.accountId || answered.month !== answers.month

  /**
   * The month shown stays. What the new account doesn't have is dropped: here a currency it doesn't hold, and by
   * `monthIn`, once its months are in, one before its first transaction.
   */
  const onAccountChange = ({ value: accountId }: { value: string }) => {
    const chosen = accountOf(accounts, accountId)
    form.setFieldValue('month', monthIn(statements, answers.month))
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
              items={statements.map((listing) => ({ value: listing.month, label: monthLabel(listing) }))}
              shown={monthIn(statements, answers.month)}
              help={loading ? 'Getting the statement…' : contentsOf(currenciesIn(statement, answers))}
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
          <Button type="submit" variant="primary" disabled={loading}>
            <Download aria-hidden="true" className="size-4" />
            Download
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
