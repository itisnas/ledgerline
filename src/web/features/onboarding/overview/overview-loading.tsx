import { Skeleton } from '@/web/components/panel'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { times } from '@/web/lib/utils'

/** A section card: its icon tile, "Section 2", title, description, then its status and button. */
function SectionCardSkeleton() {
  return (
    <div className="card flex min-h-38 items-start gap-3.5 p-4">
      <Skeleton className="size-9 shrink-0 rounded-[10px]" />
      <div className="flex flex-1 flex-col gap-0.5">
        <SkeletonLine size="caption" className="w-16" />
        <SkeletonLine size="title" className="w-2/5" />
        <SkeletonLine className="w-4/5" />
        <div className="mt-2.5 flex items-center justify-between">
          <Skeleton className="h-5.5 w-22 rounded-full" />
          <Skeleton className="h-7 w-16" />
        </div>
      </div>
    </div>
  )
}

/** An end-column card: a title and a few lines. */
function AsideCardSkeleton({ lines }: { lines: number }) {
  return (
    <div className="card flex flex-col gap-3 p-4">
      <SkeletonLine size="title" className="w-2/5" />
      {times(lines).map((i) => (
        <SkeletonLine key={i} className={i === lines - 1 ? 'w-3/5' : 'w-full'} />
      ))}
    </div>
  )
}

/**
 * An application's overview before it loads: the header, progress card, the seven section cards and the
 * end column, at their sizes. Which banner or requests a status adds arrives with the application.
 */
export function OverviewLoading() {
  return (
    <LoadingRegion what="application">
      {/* PageHeader's row. Until the entity's name arrives, the heading says what the page is: an application. */}
      <div className="flex min-h-9 flex-col gap-0.5">
        <div className="flex items-center gap-3">
          <h1>
            <span className="sr-only">Application</span>
            <SkeletonLine size="page" className="w-48" />
          </h1>
          <Skeleton className="h-5.5 w-14 rounded-full" />
        </div>
        <SkeletonLine className="w-80" />
      </div>
      <div aria-hidden="true" className="overview-grid">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-56.5 rounded-card" />
          <div className="grid grid-cols-2 gap-3">
            {times(7).map((i) => (
              <SectionCardSkeleton key={i} />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <AsideCardSkeleton lines={4} />
          <AsideCardSkeleton lines={5} />
        </div>
      </div>
    </LoadingRegion>
  )
}
