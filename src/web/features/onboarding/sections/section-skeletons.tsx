import type { ReactNode } from 'react'
import type { SectionName } from '@/contract'
import { Skeleton } from '@/web/components/skeleton'
import { SkeletonLine } from '@/web/components/skeletons'
import { cn, times } from '@/web/lib/utils'

/*
  Each section's form while its application loads, laid out like the form a new application shows:
  the same columns, cards and control heights, so the page doesn't jump when the answers arrive.
  Answers can add fields (a fintech's licence, a hand-entered company), which then grow the page below.
*/

/** A labelled field while it loads: its label, and its control at the control's height (h-8, or a textarea's). */
function SkeletonField({ control = 'h-8' }: { control?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <SkeletonLine className="w-28" />
      <Skeleton className={control} />
    </div>
  )
}

/** A row of pills or chips, e.g. a section's choices, at their height. */
function SkeletonChips({ widths, height = 'h-8' }: { widths: string[]; height?: string }) {
  return (
    <div className="flex flex-wrap gap-2">
      {widths.map((width, i) => (
        <Skeleton key={i} className={cn('rounded-full', height, width)} />
      ))}
    </div>
  )
}

interface CardLinesProps {
  className?: string
  lines?: number
  children?: ReactNode
}

/** A card with a title and a line or two under it, e.g. an entity type choice or a document row. */
function CardLines({ className, lines = 2, children }: CardLinesProps) {
  return (
    <div className={cn('card flex gap-3 p-4 shadow-none', className)}>
      {children}
      <div className="flex flex-1 flex-col gap-1">
        <SkeletonLine size="title" className="w-2/5" />
        {times(lines).map((i) => (
          <SkeletonLine key={i} className={i === lines - 1 ? 'w-3/5' : 'w-4/5'} />
        ))}
      </div>
    </div>
  )
}

function EntityTypeSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <SkeletonLine className="w-48" />
      <div className="grid grid-cols-2 gap-3">
        {times(6).map((i) => (
          <CardLines key={i} className="min-h-24.25">
            <Skeleton className="mt-0.5 size-4 rounded-full" />
          </CardLines>
        ))}
      </div>
    </div>
  )
}

function CompanyDetailsSkeleton() {
  return (
    <>
      <div className="form-grid">
        <SkeletonField />
      </div>
      <div className="form-grid">
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
        <SkeletonField />
      </div>
    </>
  )
}

function BusinessProfileSkeleton() {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <SkeletonField control="h-21" />
        <SkeletonLine size="caption" className="w-64" />
      </div>
      <div className="form-grid">
        <SkeletonField />
        <SkeletonField />
      </div>
      <div className="flex flex-col gap-1.5">
        <SkeletonLine className="w-48" />
        <SkeletonChips widths={['w-32', 'w-24', 'w-20', 'w-28']} height="h-7" />
      </div>
      <div className="flex flex-col gap-1.5">
        <SkeletonLine className="w-32" />
        <SkeletonChips widths={['w-16', 'w-16', 'w-16']} height="h-7" />
      </div>
      <div className="flex flex-col gap-1.5">
        <SkeletonLine className="w-44" />
        <SkeletonChips widths={['w-20', 'w-23', 'w-20', 'w-18', 'w-20']} />
      </div>
      <div className="flex flex-col gap-1.5">
        <SkeletonLine className="w-52" />
        <div className="grid grid-cols-3 gap-2">
          {times(3).map((i) => (
            <CardLines key={i} className="min-h-24" lines={1} />
          ))}
        </div>
      </div>
    </>
  )
}

function PeopleSkeleton() {
  return (
    <>
      {times(2).map((i) => (
        <CardLines key={i} className="min-h-24 items-center" lines={1}>
          <Skeleton className="size-8 shrink-0 rounded-full" />
        </CardLines>
      ))}
      <CardLines className="min-h-22.5" lines={1} />
      <Skeleton className="h-8 w-29 self-start" />
    </>
  )
}

function IdentitySkeleton() {
  return (
    <>
      <div className="flex items-center gap-2.5">
        <Skeleton className="size-6.5 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col">
          <SkeletonLine className="w-32" />
          <SkeletonLine size="caption" className="w-72" />
        </div>
      </div>
      <SkeletonLine size="section" className="w-40" />
      <div className="grid grid-cols-3 gap-3">
        {times(3).map((i) => (
          <CardLines key={i} className="min-h-24.25" lines={1}>
            <Skeleton className="mt-0.5 size-4 rounded-full" />
          </CardLines>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-62 rounded-card" />
        <Skeleton className="h-62 rounded-card" />
      </div>
    </>
  )
}

function DocumentsSkeleton() {
  return (
    <div className="card overflow-hidden shadow-none">
      {times(4).map((i) => (
        <div key={i} className="flex items-center gap-3.5 border-line p-4 not-first:border-t">
          <Skeleton className="size-9 shrink-0 rounded-lg" />
          <div className="flex flex-1 flex-col">
            <SkeletonLine size="title" className="w-2/5" />
            <SkeletonLine className="w-3/4" />
          </div>
          <Skeleton className="h-7 w-21 shrink-0" />
        </div>
      ))}
    </div>
  )
}

function ReviewSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {times(6).map((i) => (
          <CardLines key={i} className="min-h-27" />
        ))}
      </div>
      <CardLines className="min-h-42" lines={3} />
    </>
  )
}

const SKELETON: Record<SectionName, () => ReactNode> = {
  'Entity type': EntityTypeSkeleton,
  'Company details': CompanyDetailsSkeleton,
  'Business profile': BusinessProfileSkeleton,
  People: PeopleSkeleton,
  'Verify your identity': IdentitySkeleton,
  Documents: DocumentsSkeleton,
  'Declarations and review': ReviewSkeleton,
}

export function SectionFormSkeleton({ section }: { section: SectionName }) {
  const Form = SKELETON[section]

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Form />
    </div>
  )
}

/** An end column while its words load (Verify your identity's names the applicant). */
export function AsideSkeleton() {
  return (
    <div aria-hidden="true" className="why-we-ask">
      <SkeletonLine size="title" className="w-24" />
      <div className="flex flex-col">
        <SkeletonLine className="w-full" />
        <SkeletonLine className="w-full" />
        <SkeletonLine className="w-3/5" />
      </div>
      <div className="flex flex-col">
        <SkeletonLine className="w-full" />
        <SkeletonLine className="w-2/5" />
      </div>
    </div>
  )
}
