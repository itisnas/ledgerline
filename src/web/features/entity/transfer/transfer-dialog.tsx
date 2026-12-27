import { useQueryErrorResetBoundary } from '@tanstack/react-query'
import { lazyRouteComponent } from '@tanstack/react-router'
import { useEffect, type RefObject } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/web/components/dialog'
import { Panel } from '@/web/components/panel'
import { TransferSkeleton } from './transfer-skeleton'

// Apart from the page, which waits for less without it: it brings TanStack DB. The router's lazy, not React's: once
// loaded it draws at once, with no skeleton, and after a failure it can be fetched again.
const TransferForm = lazyRouteComponent(() => import('./transfer-form'), 'TransferForm')

const loadForm = () => void TransferForm.preload?.()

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

  // Once the page has drawn, so the form is ready before anyone opens it.
  useEffect(loadForm, [])

  const retry = () => {
    loadForm()
    reset()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent finalFocus={finalFocus} className="gap-3.5 overflow-y-auto p-5 sm:max-w-150">
        <DialogTitle className="pe-10">Internal transfer</DialogTitle>
        <Panel
          className="overflow-visible rounded-none border-0 bg-transparent shadow-none"
          skeleton={<TransferSkeleton entityId={entityId} />}
          what="the accounts"
          onRetry={retry}
        >
          <TransferForm entityId={entityId} accountId={accountId} onSent={() => onOpenChange(false)} />
        </Panel>
      </DialogContent>
    </Dialog>
  )
}
