import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/web/lib/utils'

interface SkeletonProps {
  className?: string
  style?: CSSProperties
  /** What it stands for, unseen, to be as wide as. */
  children?: ReactNode
}

/** A soft bar in the line colour at 60% with a slow shimmer. Size it with className, or by what it stands for. */
export function Skeleton({ className, style, children }: SkeletonProps) {
  return (
    <span aria-hidden="true" style={style} className={cn('block rounded-md bg-skeleton skeleton-shimmer', className)}>
      {children && <span className="invisible">{children}</span>}
    </span>
  )
}
