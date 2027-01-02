import type { AccountListing, TransactionLine, TransactionsAsked } from '@/contract'
import { EXPORT } from '@/domain/banking/access'
import { ukDay } from '@/domain/uk-day'
import { Can } from '@/web/components/access'
import type { Size } from '@/web/components/button-variants'
import { ExportButton } from '@/web/components/export-button'
import { downloadCsv } from '@/web/lib/csv'
import { useExportTransactions } from '../api'
import { hasRunningBalance, ledgerCsv, rowsOf } from './ledger-rows'

interface ExportLedgerProps {
  entityId: string
  /** Those the lines may be in, for their names. */
  accounts: Pick<AccountListing, 'id' | 'name'>[]
  /** The filters. */
  asked: TransactionsAsked
  /** The filters leave nothing to save. */
  empty: boolean
  size?: Size
}

/** Saves every line the filters leave, not only a page of them, as today's CSV file. */
export function ExportLedger({ entityId, accounts, asked, empty, size }: ExportLedgerProps) {
  const { mutate: exportLines, isPending } = useExportTransactions(entityId)
  const save = (lines: TransactionLine[]) =>
    downloadCsv(`transactions-${ukDay(new Date())}.csv`, ledgerCsv(rowsOf(lines, accounts), hasRunningBalance(asked)))

  return (
    <Can do={EXPORT}>
      <ExportButton disabled={empty} exporting={isPending} onExport={() => exportLines({ asked, save })} size={size} />
    </Can>
  )
}
