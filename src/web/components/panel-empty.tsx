import type { ReactNode } from 'react'
import { cn } from '@/web/lib/utils'
import { frameHeight, type TableFrame } from './table-frame'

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

interface PanelEmptyProps {
  title: string
  /** The panel's own drawing, where its board has one. */
  illustration?: ReactNode
  /** A page whose whole content is this empty state (404, 403) makes its title the page's h1. */
  heading?: 'p' | 'h1'
  children?: ReactNode
  action?: ReactNode
  className?: string
  /** A paged table's, which has no rows to show: this takes their room. */
  frame?: TableFrame
}

/** Empty state, inside the same frame at the same height as the content would have. */
export function PanelEmpty({
  title,
  illustration = <LedgerIllustration />,
  heading = 'p',
  children,
  action,
  className,
  frame,
}: PanelEmptyProps) {
  const Title = heading

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 p-8 text-center',
        frame ? 'table-area' : 'flex-1',
        className,
      )}
      style={{ height: frame && frameHeight(frame) }}
    >
      {illustration}
      <Title className="text-card-title font-semibold">{title}</Title>
      {children && <p className="max-w-[320px] text-table text-ink-muted">{children}</p>}
      {action}
    </div>
  )
}
