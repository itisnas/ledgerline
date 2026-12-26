import { cn } from '@/web/lib/utils'

/** A soft bar in the line colour at 60% with a slow shimmer. Size it with className. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" style={style} className={cn('block rounded-md bg-skeleton skeleton-shimmer', className)} />
  )
}
