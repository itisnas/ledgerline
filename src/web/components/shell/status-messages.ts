import type { Service } from '@/contract'
import { formatTime } from '@/web/lib/format'

const UNAVAILABLE: Record<Service, string> = {
  fx: 'FX quotes are temporarily unavailable.',
  payments: 'Payments are temporarily unavailable.',
  onboarding: 'Onboarding is temporarily unavailable.',
}

/** The warning banner's text, for a degraded backend. */
export function warningMessage(downService: Service | undefined) {
  if (downService) return `${UNAVAILABLE[downService]} Everything else is working.`

  return 'Some services are running slowly.'
}

/** The danger banner's text, for a backend we can't reach or a browser that's offline. */
export function dangerMessage(online: boolean, newestDataAt: number) {
  const showing = newestDataAt ? ` Showing data from ${formatTime(newestDataAt)}.` : ''
  if (!online) return `You’re offline.${showing} We’ll reconnect when you’re back online.`

  return `We can’t reach Ledgerline right now.${showing}`
}

export function countdownText(seconds: number, isChecking: boolean) {
  if (isChecking || seconds === 0) return 'Retrying…'

  return `Retrying in ${seconds}s…`
}
