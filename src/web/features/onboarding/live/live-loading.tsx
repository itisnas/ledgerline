import { Skeleton } from '@/web/components/skeleton'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { times } from '@/web/lib/utils'

/** A row of what went live: its tick, title and caption, and for the accounts, a line each. */
function RowSkeleton({ lines }: { lines: number }) {
  return (
    <div className="flex gap-3 border-b border-line py-3 last:border-b-0">
      <Skeleton className="size-4.5" />
      <div className="flex flex-1 flex-col">
        <SkeletonLine className="w-2/5" />
        {lines > 0 && (
          <div className="mt-1.5 flex flex-col gap-1.5">
            {times(lines).map((i) => (
              <SkeletonLine key={i} className="w-full" />
            ))}
          </div>
        )}
        <SkeletonLine size="caption" className={lines > 0 ? 'mt-1.5 w-4/5' : 'w-3/5'} />
      </div>
    </div>
  )
}

/** The live page's card while the accounts open: the illustration, heading, two lines, four rows and the button. */
export function LiveLoading() {
  return (
    <LoadingRegion what="your accounts" className="flex-1 items-center justify-center">
      <div className="card flex w-150 flex-col items-center gap-3 px-10 pt-10 pb-8">
        <Skeleton className="h-28 w-42" />
        <span className="flex h-11 items-center">
          <Skeleton className="h-8 w-80" />
        </span>
        <div className="flex w-110 flex-col">
          <SkeletonLine size="body" className="w-full" />
          <SkeletonLine size="body" className="mx-auto w-3/5" />
        </div>
        <div className="mt-3 w-full border-t border-line">
          <RowSkeleton lines={3} />
          {times(3).map((i) => (
            <RowSkeleton key={i} lines={0} />
          ))}
        </div>
        <Skeleton className="mt-3 h-9 w-36" />
      </div>
    </LoadingRegion>
  )
}
