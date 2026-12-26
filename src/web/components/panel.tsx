import { CircleAlert } from 'lucide-react'
import {
  Component,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { Button } from '@/web/components/button'
import { cn } from '@/web/lib/utils'

/*
  One frame, swapped insides (spec, "Loading performance and layout stability").
  - The frame sets the size; give it a fixed or minimum height through className.
  - Content may suspend (useSuspenseQuery). Cached data renders at once, never a skeleton.
  - A skeleton that has been shown stays at least 300ms, then content fades in over 120ms.
  - Errors stay inside the frame with Retry; the rest of the page keeps rendering.
  - The frame is aria-busy while its skeleton shows, so tests and screen readers can tell.
*/

const MIN_SKELETON_MS = 300

/** `?state=loading` on any screen holds every panel in its skeleton (spec: layout stability checks). */
const forcedLoading = () => new URLSearchParams(window.location.search).get('state') === 'loading'

type PanelProps = {
  /** Frame size and look. Defaults to a card. */
  className?: string
  /** Rendered in the frame, above the swapping body, from the first frame. */
  header?: ReactNode
  /** Pixel-identical to the content: same padding, gaps, row heights and row count. */
  skeleton: ReactNode
  children: ReactNode
  /** Force the loading state (?state=loading and the design-system gallery). */
  loading?: boolean
  /** What the error says could not load, e.g. "recent payments". */
  what?: string
  onRetry?: () => void
  /** Id of the panel's heading, which names it as a region. */
  labelledBy?: string
  /** Names the panel as a region when it has no heading, e.g. a stat card. */
  label?: string
}

/**
 * Marks the enclosing frame busy while loading, so assistive technology knows. Returns a ref for the state's root
 * element.
 */
function useFrameState(state: 'loading' | 'ready' | 'error') {
  const rootRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // Our own element is attached by now; the frame's ref is not yet on first commit, so walk up.
    const frame = rootRef.current?.closest<HTMLElement>('[data-panel]')
    frame?.setAttribute('aria-busy', String(state === 'loading'))
  })

  return rootRef
}

function SkeletonShown({ shownAtRef, children }: { shownAtRef: RefObject<number | null>; children: ReactNode }) {
  const rootRef = useFrameState('loading')
  useLayoutEffect(() => {
    // Panel owns this ref; the skeleton stamps when it first appeared.
    // oxlint-disable-next-line react/immutability
    shownAtRef.current ??= performance.now()
  }, [shownAtRef])

  return (
    <div ref={rootRef} className="flex min-h-0 flex-1 flex-col">
      {children}
    </div>
  )
}

function Ready({ fade, children }: { fade: boolean; children: ReactNode }) {
  const rootRef = useFrameState('ready')

  return (
    <div
      ref={rootRef}
      className={cn(
        'flex min-h-0 flex-1 flex-col',
        fade && 'motion-safe:animate-in motion-safe:fade-in motion-safe:duration-120',
      )}
    >
      {children}
    </div>
  )
}

function Reveal({
  shownAtRef,
  skeleton,
  children,
}: {
  shownAtRef: RefObject<number | null>
  skeleton: ReactNode
  children: ReactNode
}) {
  // Read once, in the initializer, on the render where data first arrives: was a skeleton shown, and when?
  // oxlint-disable-next-line react/refs
  const [skeletonSince] = useState(() => shownAtRef.current)
  const wasLoading = skeletonSince !== null
  const [hold, setHold] = useState(() =>
    skeletonSince === null ? 0 : Math.max(0, MIN_SKELETON_MS - (performance.now() - skeletonSince)),
  )

  useEffect(() => {
    if (!hold) return

    const t = setTimeout(() => setHold(0), hold)

    return () => clearTimeout(t)
  }, [hold])

  if (hold) {
    return <SkeletonShown shownAtRef={shownAtRef}>{skeleton}</SkeletonShown>
  }

  return <Ready fade={wasLoading}>{children}</Ready>
}

function PanelError({ what, onRetry }: { what: string; onRetry: () => void }) {
  const rootRef = useFrameState('error')

  return (
    <div ref={rootRef} role="alert" className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center">
      <CircleAlert aria-hidden="true" className="size-4.5 text-danger" />
      <p className="text-table text-ink-muted">We couldn’t load {what}.</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </div>
  )
}

type BoundaryProps = { what: string; onRetry?: () => void; children: ReactNode }

class PanelErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }

  retry = () => {
    this.props.onRetry?.()
    this.setState({ failed: false })
  }
  render() {
    if (!this.state.failed) return this.props.children

    return <PanelError what={this.props.what} onRetry={this.retry} />
  }
}

export function Panel({
  className,
  header,
  skeleton,
  children,
  loading = false,
  what = 'this',
  onRetry,
  labelledBy,
  label,
}: PanelProps) {
  const skeletonShownAt = useRef<number | null>(null)

  return (
    <section
      data-panel=""
      aria-busy="true"
      aria-labelledby={labelledBy}
      aria-label={label}
      className={cn('card flex flex-col overflow-hidden', className)}
    >
      {header}
      <div className="relative flex min-h-0 flex-1 flex-col">
        {loading || forcedLoading() ? (
          <SkeletonShown shownAtRef={skeletonShownAt}>{skeleton}</SkeletonShown>
        ) : (
          <PanelErrorBoundary what={what} onRetry={onRetry}>
            <Suspense fallback={<SkeletonShown shownAtRef={skeletonShownAt}>{skeleton}</SkeletonShown>}>
              <Reveal shownAtRef={skeletonShownAt} skeleton={skeleton}>
                {children}
              </Reveal>
            </Suspense>
          </PanelErrorBoundary>
        )}
      </div>
    </section>
  )
}

/** Line drawing in primary with one brass detail (canvas board 0). */
function LedgerIllustration() {
  return (
    <svg width="120" height="84" viewBox="0 0 120 84" fill="none" aria-hidden="true">
      <rect x="14" y="10" width="92" height="66" rx="6" stroke="var(--primary-text)" strokeWidth="1.5" />
      <path d="M60 10v66" stroke="var(--primary-text)" strokeWidth="1.5" />
      <path
        d="M24 26h26M24 36h26M24 46h20M70 26h26M70 36h26M70 46h16"
        stroke="var(--primary-text)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".5"
      />
      <path d="M70 58h18" stroke="var(--brass)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/** Empty state, inside the same frame at the same height as the content would have. */
export function PanelEmpty({
  title,
  illustration = <LedgerIllustration />,
  heading = 'p',
  children,
  action,
  className,
}: {
  title: string
  /** The panel's own drawing, where its board has one. */
  illustration?: ReactNode
  /** A page whose whole content is this empty state (404, 403) makes its title the page's h1. */
  heading?: 'p' | 'h1'
  children?: ReactNode
  action?: ReactNode
  className?: string
}) {
  const Title = heading

  return (
    <div className={cn('flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center', className)}>
      {illustration}
      <Title className="text-card-title font-semibold">{title}</Title>
      {children && <p className="max-w-[320px] text-table text-ink-muted">{children}</p>}
      {action}
    </div>
  )
}

/** A soft bar in the line colour at 60% with a slow shimmer. Size it with className. */
export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" style={style} className={cn('block rounded-md bg-skeleton skeleton-shimmer', className)} />
  )
}
