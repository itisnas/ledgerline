import { Skeleton } from '@/web/components/panel'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { times } from '@/web/lib/utils'
import { CLIENT_SECTIONS, COMING_TOOLS, REVIEW_TOOLS } from './review-sections'

/** The case's name, reference, badges and its assignee, queue time and submission, at their sizes. */
function CaseSummarySkeleton() {
  return (
    <div className="flex flex-col gap-2 border-b border-line p-4">
      {/* Until the entity's name arrives, the heading says what the page is: an application. */}
      <h1 className="flex h-7 items-center">
        <span className="sr-only">Application</span>
        <Skeleton className="h-5 w-44" />
      </h1>
      <SkeletonLine className="w-56" />
      <div className="flex gap-1.5">
        <Skeleton className="h-5.5 w-24 rounded-full" />
        <Skeleton className="h-5.5 w-20 rounded-full" />
      </div>
      <div aria-hidden="true" className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        {['w-16', 'w-14', 'w-17'].map((width) => (
          <div key={width} className="contents">
            <SkeletonLine className={width} />
            <SkeletonLine className="w-36" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** The sections and tools need no data, so they're drawn; only each section's state waits. */
function ReviewNavSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col p-2">
      <span className="review-nav-group pt-1">Client’s sections</span>
      {CLIENT_SECTIONS.map(({ key, label }) => (
        <span key={key} className="review-nav-item">
          <Skeleton className="size-2 shrink-0 rounded-full" />
          {label}
          <Skeleton className="ms-auto h-2.5 w-12" />
        </span>
      ))}
      <span className="review-nav-group">Review</span>
      {REVIEW_TOOLS.map(({ label, icon: Icon }) => (
        <span key={label} className="review-nav-item">
          <Icon className="size-4" />
          {label}
          <Skeleton className="ms-auto h-2.5 w-12" />
        </span>
      ))}
      {COMING_TOOLS.map(({ label, icon: Icon }) => (
        <span key={label} className="review-nav-item">
          <Icon className="size-4" />
          {label}
        </span>
      ))}
    </div>
  )
}

/** A field being checked: its label, value and the Verify or Flag control. */
function FieldRowSkeleton() {
  return (
    <div className="field-row">
      <span className="pt-1">
        <SkeletonLine className="w-24" />
      </span>
      <span className="pt-1">
        <SkeletonLine className="w-48" />
      </span>
      <Skeleton className="h-7.5 w-36 rounded-[9px]" />
    </div>
  )
}

/**
 * A case before it loads (canvas CmpWorkspace): the case column, the open section's fields and the decision bar, at
 * their sizes. It fills the panel as the workspace does, so it has no page gap. One query brings the whole case, so it
 * is one loading view, not one per panel.
 */
export function WorkspaceLoading() {
  return (
    <LoadingRegion what="case" className="flex-1 gap-0">
      <div className="review-grid">
        <div className="review-case-column">
          <CaseSummarySkeleton />
          <ReviewNavSkeleton />
        </div>
        <div aria-hidden="true" className="flex min-w-0 flex-col gap-4 px-8 py-6">
          <div className="flex h-7 items-center gap-2.5">
            <SkeletonLine size="section" className="w-36" />
            <SkeletonLine className="w-12" />
          </div>
          <div className="card overflow-hidden">
            {times(3).map((i) => (
              <FieldRowSkeleton key={i} />
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="decision-bar">
        <span className="flex-1">
          <SkeletonLine className="w-80" />
        </span>
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-8 w-20" />
        <Skeleton className="h-8 w-22" />
      </div>
    </LoadingRegion>
  )
}
