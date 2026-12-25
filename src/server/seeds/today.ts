import { DAY_MS, daysBetween } from '@/domain/compliance/working-days'

/** The seed's own "today": the date on the canvas boards, which every seeded date is written around. */
export const SEED_TODAY = '2026-12-15'

// A timestamp as the seed writes it, e.g. "2026-12-08T09:00:00Z". Dates of birth have no time, so they never move.
const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/

function moved(timestamp: string, days: number) {
  return new Date(Date.parse(timestamp) + days * DAY_MS).toISOString()
}

/** A document's date moves with its upload, so "under 3 months old" reads as on the boards. */
const movedDay = (date: string, days: number) => moved(`${date}T00:00:00Z`, days).slice(0, 10)

function movedValue(key: string, value: unknown, days: number) {
  if (typeof value !== 'string') return value
  if (TIMESTAMP.test(value)) return moved(value, days)
  if (key === 'datedOn') return movedDay(value, days)

  return value
}

/**
 * The seed with every timestamp, and every document's date, moved by whole days, so SEED_TODAY lands on `now`'s date:
 * ages, the SLA and "this week" read as on the boards whenever the demo is seeded. Times of day stay as written.
 */
export function anchoredToToday<Seed>(seed: Seed, now = new Date()): Seed {
  const days = daysBetween(SEED_TODAY, now)
  if (days === 0) return seed

  return JSON.parse(JSON.stringify(seed), (key, value: unknown) => movedValue(key, value, days))
}
