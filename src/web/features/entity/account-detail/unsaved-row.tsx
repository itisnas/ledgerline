import type { WriteStatus } from '@/web/api/optimistic-collection'
import { Button } from '@/web/components/button'
import { Money } from '@/web/components/money'
import { TableCell, TableRow } from '@/web/components/table'
import { formatLogTime } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { useTransfers, type UnsavedTransfer } from '../transfer/transfers'
import { REFERENCE_HIDDEN } from './transaction-columns'

export interface UnsavedRowProps {
  transfer: UnsavedTransfer & { status: WriteStatus }
  /** Called once Retry or Dismiss has taken its button away, so focus has somewhere to go. */
  onAnswered: () => void
}

/** Where an unsaved transfer has got to: "Saving…", or "Not saved" with what to do about it. */
function UnsavedState({ transfer, onAnswered }: UnsavedRowProps) {
  const transfers = useTransfers()
  const { id, line, status } = transfer
  if (status === 'saving') return <span className="text-ink-muted">Saving…</span>

  const retry = () => {
    void transfers.retry(id)
    onAnswered()
  }
  const dismiss = () => {
    transfers.dismiss(id)
    onAnswered()
  }

  return (
    <span className="flex items-center gap-2">
      <span className="font-medium text-danger">Not saved</span>
      {status === 'failed' && (
        <Button variant="tertiary" size="sm" aria-label={`Retry: ${line.description}`} onClick={retry}>
          Retry
        </Button>
      )}
      <Button variant="tertiary" size="sm" aria-label={`Dismiss: ${line.description}`} onClick={dismiss}>
        Dismiss
      </Button>
    </span>
  )
}

/** A transfer among the ledger's lines, at a line's own height. Its state takes the Type column, which it doesn't need. */
export function UnsavedRow({ transfer, onAnswered }: UnsavedRowProps) {
  const { line, status } = transfer

  return (
    <TableRow>
      <TableCell className="text-ink-muted tabular-nums">
        {status === 'saving' ? 'Just now' : formatLogTime(line.at)}
      </TableCell>
      <TableCell colSpan={2}>
        <span className="flex items-center justify-between gap-3">
          <span className="truncate font-medium">{line.description}</span>
          <UnsavedState transfer={transfer} onAnswered={onAnswered} />
        </span>
      </TableCell>
      <TableCell className={cn('truncate text-ink-muted', REFERENCE_HIDDEN)}>{line.reference}</TableCell>
      <TableCell className="text-end">
        <Money amount={line.amount} currency={line.currency} signed className="flex justify-end" />
      </TableCell>
    </TableRow>
  )
}
