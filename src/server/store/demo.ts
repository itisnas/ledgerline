import type { DemoHealth, DemoSettings } from '@/contract'
import { read, reset, write } from './db'

export const demoSettings = () => read().demo

export function saveDemoSettings(settings: DemoSettings) {
  write((db) => {
    db.demo = settings
  })
}

/** The health Demo controls set, before any scheduled outage is applied (see health.ts). */
export const storedHealth = () => read().health

export function saveHealth(health: DemoHealth) {
  write((db) => {
    db.health = health
  })
}

/** Back to the seed data. Whoever is signed in stays signed in: it resets the demo, not the presenter. */
export function resetKeepingSession() {
  const signedIn = read().sessionUserId

  reset()

  write((db) => {
    db.sessionUserId = signedIn
  })
}
