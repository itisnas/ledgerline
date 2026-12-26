import { delay } from 'msw'
import { currentHealth } from './health'

type LatencyKind = 'critical' | 'default' | 'accounts' | 'payments' | 'trades' | 'subAccounts' | 'transactions'

/**
 * Latency in ms. Critical data (session, summaries) is fast; the rest varies. A dashboard's panels each have their
 * own range, so they arrive one by one and in a different order each time (spec: one endpoint per panel).
 */
const LATENCY: Record<LatencyKind, [number, number]> = {
  critical: [80, 150],
  default: [150, 900],
  accounts: [200, 400],
  payments: [300, 700],
  trades: [500, 900],
  subAccounts: [250, 500],
  transactions: [300, 800],
}

/** Wait like a real backend: a range per kind of call, an occasional 2–3s tail, ×3 when degraded. */
export async function latency(kind: LatencyKind = 'default') {
  const [min, max] = LATENCY[kind]
  const hasTail = kind !== 'critical' && Math.random() < 0.03
  const ms = hasTail ? 2000 + Math.random() * 1000 : min + Math.random() * (max - min)
  const slowdown = currentHealth().mode === 'degraded' ? 3 : 1
  await delay(ms * slowdown)
}
