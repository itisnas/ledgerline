import { useQueryClient } from '@tanstack/react-query'
import { CircleX, TriangleAlert, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { HEALTH_POLL_MS, useConnection, useNewestDataAt, type ConnectionStatus } from '@/api/connection'
import { sessionKeys } from '@/api/session'
import type { Service } from '@/api/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const UNAVAILABLE: Record<Service, string> = {
  fx: 'FX quotes are temporarily unavailable.',
  payments: 'Payments are temporarily unavailable.',
  onboarding: 'Onboarding is temporarily unavailable.',
}

const time = (ms: number) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(ms)

/** A toast when the backend recovers, then fresh data for everything on screen. */
function useRecovery(status: ConnectionStatus) {
  const qc = useQueryClient()
  const prev = useRef(status)
  useEffect(() => {
    // "unknown" (no health check yet) says nothing new, so it never hides that we were down.
    if (status === 'unknown') return
    const was = prev.current
    prev.current = status
    if (status !== 'ok' || (was !== 'down' && was !== 'degraded')) return
    toast.success(was === 'down' ? 'You’re back online' : 'All services are running normally', {
      description: 'Everything is up to date.',
    })
    void qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== sessionKeys.health[0] })
  }, [status, qc])
}

function useSecondsUntil(at: number, active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [active])
  return Math.max(0, Math.ceil((at - now) / 1000))
}

/**
 * Overlays the top of the content area, under the top bar. It never takes layout space,
 * so it can come and go without moving anything.
 */
export function StatusBanner() {
  const qc = useQueryClient()
  const { status, online, downService, lastCheckedAt, isChecking, recheck } = useConnection()
  const newestDataAt = useNewestDataAt()
  const secs = useSecondsUntil(lastCheckedAt + HEALTH_POLL_MS, status === 'down')
  useRecovery(status)

  const down = status === 'down'
  const retryNow = () => {
    void recheck()
    void qc.refetchQueries({ type: 'active', predicate: (q) => q.queryKey[0] !== sessionKeys.health[0] })
  }

  let message = ''
  let countdown = ''
  if (down) {
    const dataAt = newestDataAt()
    const showing = dataAt ? ` Showing data from ${time(dataAt)}.` : ''
    message = online ? `We can’t reach Ledgerline right now.${showing}` : `You’re offline.${showing} We’ll reconnect when you’re back online.`
    if (online) countdown = isChecking || secs === 0 ? 'Retrying…' : `Retrying in ${secs}s…`
  } else if (status === 'degraded') {
    message = downService ? `${UNAVAILABLE[downService]} Everything else is working.` : 'Some services are running slowly.'
  }

  const Icon = !online ? WifiOff : down ? CircleX : TriangleAlert
  return (
    // The live region is always present so screen readers hear the banner arrive.
    <div role="status" aria-live={down ? 'assertive' : 'polite'} className="absolute inset-x-0 top-full z-5">
      {message && (
        <div
          data-status-banner={down ? 'danger' : 'warning'}
          className={cn(
            'flex min-h-11 items-center gap-3 px-6 py-2 text-table text-ink shadow-[0_6px_16px_rgb(21_23_28/0.08)]',
            down ? 'bg-danger-bg' : 'bg-warning-bg',
          )}
        >
          <Icon aria-hidden="true" className={cn('size-[18px] shrink-0', down ? 'text-danger' : 'text-warning')} />
          <span className="min-w-0 flex-1">
            {message}
            {/* Ticks every second: a fixed box with tabular figures, so the text around it never moves. */}
            {countdown && ' '}
            {countdown && (
              <span dir="ltr" className="inline-block w-[16ch] text-left tabular-nums">
                {countdown}
              </span>
            )}
          </span>
          {down && online && (
            <Button
              variant="secondary"
              size="sm"
              onClick={retryNow}
              className="border-danger/38 bg-danger/16 text-ink hover:border-danger/55 hover:bg-danger/26"
            >
              Retry now
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
