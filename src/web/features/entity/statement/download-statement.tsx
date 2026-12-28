import { useQueryClient, useQueryErrorResetBoundary } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { queryKeys } from '@/web/api/query-keys'
import { Button } from '@/web/components/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { IconTip } from '@/web/components/icon-tip'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { useToggle } from '@/web/lib/use-toggle'
import { useAccount, type AccountProps } from '../account-detail/use-account'
import { FieldSkeleton } from '../transfer/transfer-skeleton'
import { StatementForm } from './statement-form'
import { StatementPaper, type StatementPaperProps } from './statement-paper'

/** The form while its statement loads; only an account with several currencies has a line to choose them on. */
function StatementSkeleton({ currencies }: { currencies: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3.5">
      <FieldSkeleton />
      <FieldSkeleton help />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="my-1 h-3 w-14" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-18.5 rounded-lg" />
          <Skeleton className="h-18.5 rounded-lg" />
        </div>
      </div>
      {currencies > 1 && <Skeleton className="my-1 h-3 w-52" />}
      <Skeleton className="mt-1 h-8 w-48 self-end rounded-control" />
    </div>
  )
}

/** Prints a statement as the page's only content, named so the browser saves its PDF under that name. */
function usePrintedStatement() {
  const [paper, setPaper] = useState<StatementPaperProps>()

  function print(statement: StatementPaperProps, name: string) {
    const pageTitle = document.title
    const putPageBack = () => {
      document.title = pageTitle
      setPaper(undefined)
    }

    window.addEventListener('afterprint', putPageBack, { once: true })
    // Drawn at once: the browser prints the page as it stands when asked.
    flushSync(() => setPaper(statement))
    document.title = name
    window.print()
  }

  return { paper, print }
}

/** The icon button and its dialog: one month of an account, as a file (canvas AccountStatement). */
export function DownloadStatement({ entityId, accountId }: AccountProps) {
  const [open, dialog] = useToggle()
  const { account } = useAccount({ entityId, accountId })
  const { reset } = useQueryErrorResetBoundary()
  const queryClient = useQueryClient()
  const { paper, print } = usePrintedStatement()

  const closeAndPrint = (statement: StatementPaperProps, name: string) => {
    dialog.off()
    print(statement, name)
  }

  /** The form opens afresh, so what failed may not be asked for at once: its error goes, or it would show again later. */
  const retry = () => {
    reset()
    queryClient.removeQueries({
      queryKey: queryKeys.entity(entityId).statements,
      predicate: (query) => query.state.status === 'error',
    })
  }

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <IconTip label="Download statement">
        <DialogTrigger
          render={<Button variant="secondary" size="icon" aria-label="Download statement" className="max-sm:size-11" />}
        >
          <Download aria-hidden="true" className="size-4" />
        </DialogTrigger>
      </IconTip>
      <DialogContent className="gap-3.5 overflow-y-auto p-5 sm:max-w-110">
        <DialogTitle className="pe-10">Download statement</DialogTitle>
        <Panel
          className="overflow-visible rounded-none border-0 bg-transparent shadow-none"
          label="Statement"
          skeleton={<StatementSkeleton currencies={account.balances.length} />}
          what="the statement"
          onRetry={retry}
        >
          <StatementForm entityId={entityId} accountId={accountId} onPrint={closeAndPrint} onSaved={dialog.off} />
        </Panel>
      </DialogContent>
      {paper && <StatementPaper {...paper} />}
    </Dialog>
  )
}
