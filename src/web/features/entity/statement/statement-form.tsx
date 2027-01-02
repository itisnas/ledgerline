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

/** What the statement's file is called, by what it covers. */
const fileName = (statement: Statement, { allCurrencies, currency }: Answers, account: AccountListing) =>
  statementName({
    account: account.name,
    month: statement.month,
    currency: allCurrencies ? undefined : currency,
    soFar: !statement.complete,
  })

/**
 * The statement to show for the answers, with its account's months. It stays as it is while another account's months,
 * or another month, are on their way: `loading` until they are here.
 */
function useShownStatement(entityId: string, answers: Answers) {
  // The answers the API has answered.
  const answered = useDeferredValue(answers)
  const months = useSuspenseQuery(statementsQuery(entityId, answered.accountId))
  const month = monthIn(months.data, answered.month)
  const statement = useSuspenseQuery(statementQuery(entityId, answered.accountId, month))

  // One kept from before a transfer lacks it, so it is never offered: not while the new one comes, nor if that fails.
  const refreshing = months.isFetching || statement.isFetching
  const failure = months.error ?? statement.error
  if (failure && !refreshing) throw failure

  const loading = refreshing || answered.accountId !== answers.accountId || answered.month !== answers.month

  return { statements: months.data, statement: statement.data, loading }
}

interface StatementFormProps {
  entityId: string
  /** The account the dialog was opened on. */
  accountId: string
  /** Prints the statement, under the name its PDF takes. */
  onPrint: (paper: StatementPaperProps, name: string) => void
  onSaved: () => void
}

/** Prints or saves the statement the answers ask for, once. */
function useDownload({ entityId, onPrint, onSaved }: StatementFormProps) {
  const queryClient = useQueryClient()
  const submittedRef = useRef(false)

  /** The statement the answers ask for: here already, and up to date, as Download waits for it. */
  async function statementFor({ accountId, month }: Answers) {
    const statements = await queryClient.ensureQueryData(statementsQuery(entityId, accountId))

    return queryClient.ensureQueryData(statementQuery(entityId, accountId, monthIn(statements, month)))
  }

  return async (answers: Answers, account: AccountListing) => {
    const statement = await statementFor(answers)
    // The dialog takes a moment to fade out, when a second click would save or print it again.
    if (submittedRef.current) return

    submittedRef.current = true
    const currencies = currenciesIn(statement, answers)
    const name = fileName(statement, answers, account)

    if (answers.format === 'pdf') {
      const issuedAt = new Date().toISOString()

      return onPrint({ account, month: monthLabel(statement), issuedAt, currencies }, name)
    }

    downloadCsv(`${name}.csv`, statementCsv(currencies, account.name))
    onSaved()
  }
}

export function StatementForm(props: StatementFormProps) {
  const { entityId, accountId: openedOn } = props
  const { data: accounts } = useSuspenseQuery(entityAccountsQuery(entityId))
  const download = useDownload(props)

  const defaultValues: Answers = {
    accountId: openedOn,
    format: 'pdf',
    allCurrencies: true,
    currency: accountOf(accounts, openedOn).currency,
  }

  const form = useAppForm({
    defaultValues,
    onSubmit: ({ value }) => download(value, accountOf(accounts, value.accountId)),
  })

  const answers = useStore(form.store, (state) => state.values)
  const account = accountOf(accounts, answers.accountId)
  const held = account.balances.map((balance) => balance.currency)
  const { statements, statement, loading } = useShownStatement(entityId, answers)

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
