import { useCachedSummary } from '@/web/api/entities'
import { Skeleton } from '@/web/components/skeleton'
import { times } from '@/web/lib/utils'

/** A field's label and control, then its help if it has any. */
export function FieldSkeleton({ help = false }: { help?: boolean }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Skeleton className="my-1 h-3 w-20" />
      <Skeleton className="h-8 w-full rounded-control" />
      {help && <Skeleton className="my-0.5 h-3 w-44" />}
    </div>
  )
}

/** The form while its accounts load: a line in To for each account the entity's summary counts, or for having none. */
export function TransferSkeleton({ entityId }: { entityId: string }) {
  const summary = useCachedSummary(entityId)
  const others = Math.max(1, (summary?.accounts ?? 1) - 1)
  const related = Math.max(1, summary?.relatedAccounts ?? 0)

  return (
    <div aria-hidden="true" className="flex flex-col gap-3.5">
      <FieldSkeleton />
      <div className="flex flex-col gap-1.5">
        <Skeleton className="my-1 h-3 w-8" />
        <div className="flex flex-col gap-1 rounded-card border border-line p-1">
          {[others, related].map((rows, group) => (
            <div key={group} className="flex flex-col">
              <span className="menu-label px-2.5 pt-1.5 pb-0.5">
                <Skeleton className="inline-block h-2.5 w-20" />
              </span>
              {times(rows).map((row) => (
                <span key={row} className="flex min-h-8 items-center px-2.5">
                  <Skeleton className="h-3 w-40" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <FieldSkeleton />
        <FieldSkeleton help />
      </div>
      <FieldSkeleton help />
      <Skeleton className="h-10 w-full rounded-control" />
      <Skeleton className="mt-1 h-8 w-48 self-end rounded-control" />
    </div>
  )
}
