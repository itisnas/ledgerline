import type { ReactNode } from 'react'
import { cn } from '@/web/lib/utils'
import { Skeleton } from './skeleton'

type LineSize = 'caption' | 'table' | 'body' | 'title' | 'section' | 'page'

/**
 * Each text style's line height and the bar that stands for it, so a skeleton line is as tall as the text it replaces.
 */
const LINE: Record<LineSize, { line: string; bar: string }> = {
  caption: { line: 'h-4', bar: 'h-2.5' },
  table: { line: 'h-5', bar: 'h-3' },
  body: { line: 'h-5.25', bar: 'h-3.5' },
  title: { line: 'h-5', bar: 'h-3.5' },
  section: { line: 'h-6', bar: 'h-4' },
  page: { line: 'h-9', bar: 'h-6' },
}

/** One line of text while it loads: the line's height, with a bar of the given width in it. */
export function SkeletonLine({ size = 'table', className }: { size?: LineSize; className: string }) {
  return (
    <span aria-hidden="true" className={cn('flex items-center', LINE[size].line)}>
      <Skeleton className={cn(LINE[size].bar, className)} />
    </span>
  )
}

interface LoadingRegionProps {
  what: string
  className?: string
  children: ReactNode
}

/**
 * A page's own loading view, named and busy, so assistive technology knows the page is coming. Its gap is the
 * page's (the shell's main, the auth column), so what it holds sits where the loaded page will; a page that fills
 * the panel has none, and lays itself out with `className`.
 */
export function LoadingRegion({ what, className, children }: LoadingRegionProps) {
  return (
    <section aria-label={`Loading ${what}`} aria-busy="true" className={cn('flex flex-col gap-6', className)}>
      {children}
    </section>
  )
}

/** A table while it loads: its 36px head, then a row at each of the given heights, e.g. `h-[37px]`. */
export function TableSkeleton({ rowHeights }: { rowHeights: string[] }) {
  return (
    <div aria-hidden="true">
      <div className="flex h-9 items-center border-b border-line ps-2.5">
        <Skeleton className="h-2.5 w-20" />
      </div>
      {rowHeights.map((height, row) => (
        <div key={row} className={cn('flex items-center gap-6 border-b border-line ps-2.5 last:border-b-0', height)}>
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-40" />
        </div>
      ))}
    </div>
  )
}

/**
 * A paged table while its page or panel loads, with its own headings, which nobody can press or read yet. Hidden as well
 * as inert for the tests: Testing Library doesn't know `inert`.
 */
export function PagedTableSkeleton({ children }: { children: ReactNode }) {
  return (
    <div inert aria-hidden="true">
      {children}
    </div>
  )
}

/**
 * A page's real buttons and fields while it loads, each a bar of its own size, which nobody can press or read yet. Hidden
 * as well as inert for the tests, as above.
 */
export function ControlsSkeleton({ children }: { children: ReactNode }) {
  return (
    <div inert aria-hidden="true" className="skeleton-controls">
      {children}
    </div>
  )
}

/** A stat card while its count loads: the label, the big number and the caption line under it. */
export function StatCardSkeleton() {
  return (
    <div className="flex flex-col gap-1.5 p-4">
      <span className="flex h-5.5 items-center">
        <Skeleton className="h-3 w-22.5" />
      </span>
      <span className="flex h-9 items-center">
        <Skeleton className="h-7 w-10" />
      </span>
      <span className="flex h-4 items-center">
        <Skeleton className="h-3 w-35" />
      </span>
    </div>
  )
}
