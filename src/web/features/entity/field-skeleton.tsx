import { Skeleton } from '@/web/components/skeleton'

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
