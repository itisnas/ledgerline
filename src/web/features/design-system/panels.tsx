import { use, useState, type ReactNode } from 'react'
import { StatusBadge } from '@/web/components/badges'
import { Money } from '@/web/components/money'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
import { Skeleton } from '@/web/components/skeleton'
import { Button } from '@/web/components/button'
import type { Currency } from '@/contract'
import type { Status } from '@/web/lib/status'
import { LABEL, Section } from './shared'

// Each demo panel has content and a skeleton built to match it, row for row.

function StatContent() {
  return (
    <div className="flex flex-col gap-1.5 p-4">
      <span className="text-caption font-medium text-ink-muted">Live entities</span>
      <span className="stat-value">6</span>
      <span className="text-caption text-ink-muted">Including 1 sub-account</span>
    </div>
  )
}

function StatSkeleton() {
  return (
    <div className="flex flex-col gap-1.5 p-4">
      <span className="flex h-4 items-center">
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

const RECENT: { id: string; payee: string; status: Status; amount: number; currency: Currency }[] = [
  { id: 'PAY-10482', payee: 'Northwind Traders Ltd', status: 'Awaiting approval', amount: 1250000, currency: 'GBP' },
  { id: 'PAY-10470', payee: 'Brandt Verpackung GmbH', status: 'Approved', amount: 210000, currency: 'EUR' },
  { id: 'PAY-10473', payee: 'Bluefin Software Inc', status: 'Processing', amount: 475000, currency: 'USD' },
]

const LIST_ROW = 'flex h-11 items-center gap-3 border-b border-line px-4 last:border-b-0'

function RecentContent() {
  return (
    <div className="flex flex-col">
      {RECENT.map((p) => (
        <div key={p.id} className={LIST_ROW}>
          <span className="flex-1 truncate text-table">{p.payee}</span>
          <StatusBadge status={p.status} />
          <Money amount={p.amount} currency={p.currency} className="min-w-33 justify-end text-table" />
        </div>
      ))}
    </div>
  )
}

function RecentSkeleton() {
  return (
    <div className="flex flex-col">
      {[100, 80, 60].map((w) => (
        <div key={w} className={LIST_ROW}>
          <span className="flex-1">
            <Skeleton className="h-3.5" style={{ width: `${w}%` }} />
          </span>
          <Skeleton className="h-5.5 w-24 rounded-full" />
          <Skeleton className="h-3.5 w-33" />
        </div>
      ))}
    </div>
  )
}

function RecentHeader() {
  return (
    <div className="flex h-13 shrink-0 items-center justify-between border-b border-line px-4">
      <h3 className="text-card-title font-semibold">Recent payments</h3>
      <Button variant="tertiary">View all</Button>
    </div>
  )
}

const STAT_FRAME = 'h-28.5'
const RECENT_FRAME = 'h-46.5'

const delays = new Map<string, Promise<void>>()

interface DelayedProps {
  id: string
  ms: number
  children: ReactNode
}

/** Suspends the first time it renders for a given id, for `ms`. Demo only. */
function Delayed({ id, ms, children }: DelayedProps) {
  const delay = delays.get(id) ?? new Promise<void>((resolve) => setTimeout(resolve, ms))
  delays.set(id, delay)
  use(delay)

  return children
}

function FailsUntilRetried({ attempt }: { attempt: number }) {
  if (attempt === 0) throw new Error('Demo failure')

  return <StatContent />
}

/**
 * A forced-loading panel beside a loaded one. Whole-pixel widths, so the parity test compares boxes exactly; the pairs
 * stack where both don't fit.
 */
function ParityPairs() {
  return (
    <div className="flex flex-wrap gap-4">
      <div className="flex flex-col gap-2">
        <span className={LABEL}>Stat card · loading | loaded</span>
        <div className="flex gap-4">
          <Panel label="Stat card, loading" className={`${STAT_FRAME} w-50`} skeleton={<StatSkeleton />} loading>
            <StatContent />
          </Panel>
          <Panel label="Stat card, loaded" className={`${STAT_FRAME} w-50`} skeleton={<StatSkeleton />}>
            <StatContent />
          </Panel>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <span className={LABEL}>List panel · loading | loaded</span>
        <div className="flex gap-4">
          <Panel
            label="Recent payments, loading"
            className={`${RECENT_FRAME} w-105`}
            header={<RecentHeader />}
            skeleton={<RecentSkeleton />}
            loading
          >
            <RecentContent />
          </Panel>
          <Panel
            label="Recent payments, loaded"
            className={`${RECENT_FRAME} w-105`}
            header={<RecentHeader />}
            skeleton={<RecentSkeleton />}
          >
            <RecentContent />
          </Panel>
        </div>
      </div>
    </div>
  )
}

function ErrorAndEmpty() {
  const [attempt, setAttempt] = useState(0)

  return (
    <div className="grid grid-cols-[1fr_2fr] gap-4">
      <div className="flex flex-col gap-2">
        <span className={LABEL}>Error, contained · Retry works</span>
        <Panel
          className={STAT_FRAME}
          skeleton={<StatSkeleton />}
          what="live entities"
          onRetry={() => setAttempt(attempt + 1)}
        >
          <FailsUntilRetried attempt={attempt} />
        </Panel>
      </div>
      <div className="flex flex-col gap-2">
        <span className={LABEL}>Empty, same frame</span>
        <Panel className="h-85" header={<RecentHeader />} skeleton={<RecentSkeleton />}>
          <PanelEmpty title="No payments yet" action={<Button>New payment</Button>}>
            Payments you send from Theta Group will appear here.
          </PanelEmpty>
        </Panel>
      </div>
    </div>
  )
}

function LiveStreaming() {
  const [run, setRun] = useState(0)

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <span className={LABEL}>
          Live: data arrives at 150, 600 and 1,100ms. Skeletons hold at least 300ms, then fade in.
        </span>
        <Button variant="secondary" size="sm" onClick={() => setRun(run + 1)}>
          Replay
        </Button>
      </div>
      <div key={run} className="grid grid-cols-[1fr_1fr_2fr] gap-4">
        <Panel label="Arrives at 150ms" className={STAT_FRAME} skeleton={<StatSkeleton />}>
          <Delayed id={`${run}-a`} ms={150}>
            <StatContent />
          </Delayed>
        </Panel>
        <Panel label="Arrives at 600ms" className={STAT_FRAME} skeleton={<StatSkeleton />}>
          <Delayed id={`${run}-b`} ms={600}>
            <StatContent />
          </Delayed>
        </Panel>
        <Panel
          label="Arrives at 1,100ms"
          className={RECENT_FRAME}
          header={<RecentHeader />}
          skeleton={<RecentSkeleton />}
        >
          <Delayed id={`${run}-c`} ms={1100}>
            <RecentContent />
          </Delayed>
        </Panel>
      </div>
    </div>
  )
}

export function PanelSection() {
  return (
    <Section
      n="11"
      title="Panels"
      note="One frame per panel. The frame sets the size; loading, content, empty and error swap inside it. Skeletons match their content box for box."
    >
      <ParityPairs />
      <ErrorAndEmpty />
      <LiveStreaming />
    </Section>
  )
}
