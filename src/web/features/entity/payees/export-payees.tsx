import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { Payee } from '@/contract'
import { EXPORT } from '@/domain/banking/access'
import { ukDay } from '@/domain/uk-day'
import { Can } from '@/web/components/access'
import { ExportButton } from '@/web/components/export-button'
import { PAYEE_TYPE_LABEL } from '@/web/lib/banking-labels'
import { csvOf, downloadCsv } from '@/web/lib/csv'
import { payeesQuery, useExportPayees } from '../api'
import { askedFor, type PayeesSearch } from './payees-search'

const HEADER = ['Name', 'Type', 'Country', 'Currency', 'Bank details', 'Last paid', 'Payments']

/** A payee's cells, the time in full so it sorts and converts cleanly. */
const cellsOf = ({ name, type, country, currency, account, lastPaidAt, payments }: Payee) => [
  name,
  PAYEE_TYPE_LABEL[type],
  country,
  currency,
  account,
  lastPaidAt ?? '',
  String(payments),
]

const save = (payees: Payee[]) =>
  downloadCsv(`payees-${ukDay(new Date())}.csv`, csvOf([HEADER, ...payees.map(cellsOf)]))

/** Saves every payee the filters leave, not only a page of them, as today's CSV file. */
export function ExportPayees({ entityId, search }: { entityId: string; search: PayeesSearch }) {
  const asked = askedFor(search)
  // What the table asks for, so the two share one request.
  const { data: payees } = useQuery({ ...payeesQuery(entityId, asked), placeholderData: keepPreviousData })
  const { mutate: exportPayees, isPending } = useExportPayees(entityId)

  return (
    <Can do={EXPORT}>
      <ExportButton
        disabled={!payees?.total}
        exporting={isPending}
        onExport={() => exportPayees({ asked, save })}
        iconClass="size-4"
      />
    </Can>
  )
}
