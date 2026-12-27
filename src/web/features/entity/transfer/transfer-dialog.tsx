import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import type { RefObject } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/web/components/dialog'
import { Panel } from '@/web/components/panel'
import { TransferForm } from './transfer-form'
import { TransferSkeleton } from './transfer-skeleton'

interface TransferDialogProps {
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
