import { ChevronLeft, ChevronRight } from 'lucide-react'
import { ACTIVE_FILTER } from '@/web/components/active-filter'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/skeleton'
import { times } from '@/web/lib/utils'

interface TableFooterProps {
  page: number
  pages: number
  onPage?: (page: number) => void
  /** Lists each page by its number too (canvas Payments). */
  numbered?: boolean
  /** Which rows show, said aloud when it changes. */
  children: string
}

type PageNumbersProps = Pick<TableFooterProps, 'page' | 'pages' | 'onPage'>

/** A button for each page, the one shown tinted. */
function PageNumbers({ page, pages, onPage }: PageNumbersProps) {
  return times(pages)
    .map((index) => index + 1)
    .map((number) => (
      <Button
        key={number}
        variant={number === page ? 'secondary' : 'ghost'}
        size="sm"
        aria-label={`Page ${number}`}
        aria-current={number === page ? 'page' : undefined}
        className={number === page ? ACTIVE_FILTER : undefined}
        onClick={() => onPage?.(number)}
      >
        {number}
      </Button>
    ))
}

/** Under a table: what it shows, and the way to the rest (canvas Transactions, Payments). */
export function TableFooter({ page, pages, onPage, numbered = false, children }: TableFooterProps) {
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
        {numbered && <PageNumbers page={page} pages={pages} onPage={onPage} />}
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

/** The footer while its table loads, at its own height. */
export function TableFooterSkeleton() {
  return (
    <div aria-hidden="true" className="flex h-12.25 items-center border-t border-line px-4">
      <Skeleton className="h-2.5 w-44" />
    </div>
  )
}
