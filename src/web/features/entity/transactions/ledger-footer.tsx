import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/web/components/button'

type LedgerFooterProps = {
  page: number
  pages: number
  onPage?: (page: number) => void
  /** Which lines show, said aloud when it changes. */
  children: string
}

/** Under the ledger: what it shows, and the way to the rest (canvas Transactions). */
export function LedgerFooter({ page, pages, onPage, children }: LedgerFooterProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5">
      <span role="status" className="text-caption text-ink-muted">
        {children}
      </span>
      <div className="flex gap-1">
        <Button
          variant="secondary"
          size="icon-sm"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPage?.(page - 1)}
        >
          <ChevronLeft aria-hidden="true" className="size-3.5 rtl:-scale-x-100" />
        </Button>
        <Button
          variant="secondary"
          size="icon-sm"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => onPage?.(page + 1)}
        >
          <ChevronRight aria-hidden="true" className="size-3.5 rtl:-scale-x-100" />
        </Button>
      </div>
    </div>
  )
}
