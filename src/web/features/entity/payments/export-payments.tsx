import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { Payment } from '@/contract'
import { EXPORT } from '@/domain/banking/access'
import { ukDay } from '@/domain/uk-day'
import { entityAccountsQuery } from '@/web/api/entities'
import { Can } from '@/web/components/access'
import { ExportButton } from '@/web/components/export-button'
import { downloadCsv } from '@/web/lib/csv'
import { paymentsQuery, useExportPayments } from '../api'
import { withKnownAccount } from '../filter-choices'
import { paymentsCsv } from './payments-csv'
import { askedFor, NEWEST_FIRST, type PaymentsSearch } from './payments-search'

/** Saves every payment the tab and filters leave, not only a page of them, as today's CSV file. */
export function ExportPayments({ entityId, search }: { entityId: string; search: PaymentsSearch }) {
  const { data: accounts = [] } = useQuery(entityAccountsQuery(entityId))
  const asked = askedFor(withKnownAccount(search, accounts), NEWEST_FIRST)
  // What the table asks for as it opens, so the two share one request.
  const { data: payments } = useQuery({ ...paymentsQuery(entityId, asked), placeholderData: keepPreviousData })
  const { mutate: exportPayments, isPending } = useExportPayments(entityId)

  const save = (all: Payment[]) => downloadCsv(`payments-${ukDay(new Date())}.csv`, paymentsCsv(all, accounts))

  return (
    <Can do={EXPORT}>
      <ExportButton
        // Without the accounts, the file would leave out their names.
        disabled={!payments?.total || !accounts.length}
        exporting={isPending}
        onExport={() => exportPayments({ asked, save })}
        iconClass="size-4"
      />
    </Can>
  )
}
