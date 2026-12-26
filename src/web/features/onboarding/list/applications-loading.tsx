import { NewEntityButton } from '../new-entity-button'
import { PageHeader } from '@/web/components/page-header'
import { Skeleton } from '@/web/components/skeleton'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { times } from '@/web/lib/utils'

/** One stage of a card's track: its dot, name and date. */
function StageSkeleton() {
  return (
    <div className="flex flex-col gap-1.5">
      <Skeleton className="size-5 rounded-full" />
      <SkeletonLine className="w-20" />
      <SkeletonLine className="w-28" />
    </div>
  )
}

/** An open application's card: its header, stage track and who it waits on, then what's left and the ID checks. */
function ApplicationCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
        <Skeleton className="size-4 shrink-0" />
        <div className="flex flex-1 flex-col">
          <SkeletonLine size="title" className="w-40" />
          <SkeletonLine className="w-56" />
        </div>
        <Skeleton className="h-7 w-24" />
      </div>
      <div className="flex flex-col gap-5 p-4.5">
        <div className="grid grid-cols-4 gap-4">
          {times(4).map((i) => (
            <StageSkeleton key={i} />
          ))}
        </div>
        <div className="flex flex-col gap-1">
          <SkeletonLine className="w-20" />
          <SkeletonLine className="w-2/5" />
        </div>
      </div>
      <Skeleton className="h-48 rounded-none" />
    </div>
  )
}

/** The Applications page before its list loads: the title and New entity draw at once, the cards as skeletons. */
export function ApplicationsLoading() {
  return (
    <LoadingRegion what="applications">
      <PageHeader
        title="Applications"
        subtitle={<SkeletonLine className="w-72" />}
        actions={<NewEntityButton variant="primary" />}
      />
      <section aria-labelledby="in-progress" className="flex flex-col gap-3">
        <h2 className="flex items-center gap-2 text-section font-semibold">
          <span id="in-progress">In progress</span>
        </h2>
        <div aria-hidden="true" className="flex flex-col gap-3">
          <ApplicationCardSkeleton />
          <ApplicationCardSkeleton />
        </div>
      </section>
    </LoadingRegion>
  )
}
