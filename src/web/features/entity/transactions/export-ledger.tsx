import { Download } from 'lucide-react'
import { EXPORT } from '@/domain/banking/access'
import { ukDay } from '@/domain/uk-day'
import { Can } from '@/web/components/access'
import { Button } from '@/web/components/button'
import type { Size } from '@/web/components/button-variants'
import { downloadCsv } from '@/web/lib/csv'
import { ledgerCsv, type LedgerRow } from './ledger-rows'

interface ExportLedgerProps {
  rows: LedgerRow[]
  withBalance?: boolean
  size?: Size
}

/** Saves every line given, not only a page of them, as today's CSV file. */
export function ExportLedger({ rows, withBalance = false, size }: ExportLedgerProps) {
  const save = () => downloadCsv(`transactions-${ukDay(new Date())}.csv`, ledgerCsv(rows, withBalance))

  return (
    <Can do={EXPORT}>
      <Button variant="secondary" size={size} disabled={!rows.length} onClick={save}>
        <Download aria-hidden="true" className="size-3.5" />
        Export CSV
      </Button>
    </Can>
  )
}
