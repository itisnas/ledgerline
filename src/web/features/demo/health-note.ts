import type { DemoHealth, HealthMode } from '@/contract'
import { formatTime } from '@/web/lib/format'

export const MODES: { value: HealthMode; label: string; effect: string }[] = [
  { value: 'healthy', label: 'Healthy', effect: 'Normal latency, no injected errors.' },
  { value: 'degraded', label: 'Degraded', effect: 'Latency ×3. 10% of requests fail with 500 or 502.' },
  { value: 'flaky', label: 'Flaky', effect: '30% of requests fail with 503. 5% hang for 15s, then time out.' },
  { value: 'partial', label: 'Partial outage', effect: 'One service fails while the rest of the app works.' },
  { value: 'down', label: 'Down', effect: 'Every request fails with 503. Health reports down.' },
]

/** The note under the mode buttons: the scheduled outage if there is one, else what the mode does. */
export function healthNote(health: DemoHealth) {
  const schedule = health.schedule
  if (!schedule) return MODES.find((m) => m.value === health.mode)?.effect ?? ''
  if (health.mode === 'down') return `Down until ${formatTime(schedule.upAt)}.`

  return `Going down at ${formatTime(schedule.downAt)} for 2 minutes.`
}
