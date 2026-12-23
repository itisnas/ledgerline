import { useQueryClient } from '@tanstack/react-query'
import { CircleX, TriangleAlert, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { HEALTH_POLL_MS, useConnection, useNewestDataAt, type ConnectionStatus } from './connection-status'
import { isDataQuery } from '@/web/api/session'
import { Button } from '@/web/components/button'
import { countdownText, dangerMessage, warningMessage } from './status-messages'

/** A toast when the backend recovers, then fresh data for everything on screen. */
function useRecoveryToast(status: ConnectionStatus) {
  const queryClient = useQueryClient()
  const previous = useRef(status)

  useEffect(() => {
    // "unknown" (no health check yet) tells us nothing, so it must not hide that we were down.
    if (status === 'unknown') return

    const was = previous.current
    previous.current = status
    const recovered = status === 'ok' && (was === 'down' || was === 'degraded')
    if (!recovered) return

    toast.success(was === 'down' ? 'You’re back online' : 'All services are running normally', {
      description: 'Everything is up to date.',
    })

    void queryClient.invalidateQueries({ predicate: isDataQuery })
  }, [status, queryClient])
}

/** Whole seconds until `at`, ticking once a second while `active`. */
function useSecondsUntil(at: number, active: boolean) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return

    const id = setInterval(() => setNow(Date.now()), 1000)

    return () => clearInterval(id)
  }, [active])

  return Math.max(0, Math.ceil((at - now) / 1000))
}

function WarningBanner({ message }: { message: string }) {
  return (
    <div className="status-banner bg-warning-bg">
      <TriangleAlert aria-hidden="true" className="size-4.5 shrink-0 text-warning" />
      <span className="min-w-0 flex-1">{message}</span>
    </div>
  )
}

type DangerBannerProps = {
  online: boolean
  lastCheckedAt: number
  isChecking: boolean
  onRetry: () => void
}

function DangerBanner({ online, lastCheckedAt, isChecking, onRetry }: DangerBannerProps) {
  const newestDataAt = useNewestDataAt()
  const seconds = useSecondsUntil(lastCheckedAt + HEALTH_POLL_MS, online)
  const Icon = online ? CircleX : WifiOff

  return (
    <div className="status-banner bg-danger-bg">
      <Icon aria-hidden="true" className="size-4.5 shrink-0 text-danger" />
      <span className="min-w-0 flex-1">
        {dangerMessage(online, newestDataAt())}
        {online && (
          <>
            {' '}
            {/* Changes every second: a fixed box, so nothing around it moves. */}
            <span className="inline-block w-[16ch] text-left tabular-nums">{countdownText(seconds, isChecking)}</span>
          </>
        )}
      </span>
      {online && (
        <Button
          variant="secondary"
          size="sm"
          onClick={onRetry}
          className="border-danger/38 bg-danger/16 text-ink hover:border-danger/55 hover:bg-danger/26"
        >
          Retry now
        </Button>
      )}
    </div>
  )
}

/**
 * Overlays the top of the content area, under the top bar. It never takes layout space,
 * so it can come and go without moving anything.
 */
export function StatusBanner() {
  const queryClient = useQueryClient()
  const { status, online, downService, lastCheckedAt, isChecking, recheck } = useConnection()
  useRecoveryToast(status)

  const retryNow = () => {
    void recheck()
    void queryClient.refetchQueries({ type: 'active', predicate: isDataQuery })
  }

  return (
    // The live region is always there, so screen readers hear the banner arrive.
    <div
      role="status"
      aria-label="Connection"
      aria-live={status === 'down' ? 'assertive' : 'polite'}
      className="absolute inset-x-0 top-full z-5"
    >
      {status === 'down' && (
        <DangerBanner online={online} lastCheckedAt={lastCheckedAt} isChecking={isChecking} onRetry={retryNow} />
      )}
      {status === 'degraded' && <WarningBanner message={warningMessage(downService)} />}
    </div>
  )
}
