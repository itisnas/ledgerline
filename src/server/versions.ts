// Saves that carry the version they have seen: a 412 rather than overwrite newer answers.
import type { SectionName } from '@/contract'
import type { TrackedPerson } from '@/domain/onboarding/id-checks'
import { overwritesPerson, overwritesSection } from '@/domain/onboarding/versions'
import { problem } from './responses'
import { saveSection } from './store/applications'
import type { StoredApplication } from './store/db'

const stale = () => problem(412, 'Changed since you last loaded it', { detail: 'Load the latest, then try again.' })

/** One section's answers as sent: the version the client has seen, and the application they make. */
type SentAnswers = { section: SectionName; seen: number; saved: StoredApplication }

/** A 412 when storing these would overwrite newer answers. */
export const staleSection = (application: StoredApplication, { section, seen, saved }: SentAnswers) =>
  overwritesSection(section, { seen, before: application, after: saved }) ? stale() : undefined

/** Stores the section, unless that would overwrite newer answers. */
export const saveAnswers = (application: StoredApplication, sent: SentAnswers) =>
  staleSection(application, sent) ?? saveSection(application.id, () => sent.saved)

/** A 412 when changing the person, or taking them off (no `updated`), would overwrite newer details. */
export const stalePerson = (person: TrackedPerson, seen: number, updated?: TrackedPerson) =>
  overwritesPerson({ seen, before: person, after: updated }) ? stale() : undefined
