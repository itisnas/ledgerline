import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSendSection, type SendSection } from '../api'
import type { Application, SectionName } from '@/contract'
import { isEditable } from '@/domain/onboarding/applications'
import { versionOf } from '@/domain/onboarding/versions'
import { isStale } from '@/web/api/client'

/** How long the answers sit still before they save on their own. */
const AUTOSAVE_DELAY_MS = 800

/** What a section tells the save hook: how its answers are kept, compared and sent. */
export interface SectionAnswers<Answers> {
  section: SectionName
  /** The answers as the application holds them. */
  savedOf: (application: Application) => Answers
  /** The answers as they are kept, e.g. without those that don't apply. */
  applicable: (answers: Answers) => Answers
  /** The questions on screen whose answers differ between two sets. */
  changed: (on: Answers, saved: Answers) => string[]
  send: SendSection<Answers>
}

export type SectionSave = {
  /** The application as last saved. */
  saved: Application
  /** How many answers on screen differ from the saved ones. */
  unsaved: number
  saving: boolean
  failed: boolean
  /** Saves now if anything is unsaved, and answers with the application as saved. Throws if it can't save. */
  flush: () => Promise<Application>
}

/** A form section's saving: it can find its answers were changed somewhere else, and start again from the latest. */
export type FormSectionSave = SectionSave & {
  changedElsewhere: boolean
  startFrom: (latest: Application) => void
}

/** Saves the answers once they have sat still for a moment, while a save is `due`. */
function useAutosave<Answers>(answers: Answers, due: boolean, save: (answers: Answers) => Promise<unknown>) {
  useEffect(() => {
    if (!due) return

    const timer = setTimeout(() => save(answers).catch(() => undefined), AUTOSAVE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [answers, due, save])
}

/** Saves a section's answers a moment after they change, and on demand, until they turn out changed somewhere else. */
export function useSectionSave<Answers>(
  application: Application,
  onScreen: Answers,
  section: SectionAnswers<Answers>,
): FormSectionSave {
  const { section: name, applicable, changed, savedOf } = section
  const answers = useMemo(() => applicable(onScreen), [applicable, onScreen])

  const [saved, setSaved] = useState(application)
  // The same, for a save that follows another before the page has drawn again: it needs the version just saved.
  const lastSaved = useRef(application)
  const keep = (next: Application) => {
    lastSaved.current = next
    setSaved(next)
  }

  const mutation = useSendSection(application.id, section.send, keep)
  const { mutateAsync, isPending } = mutation
  const inFlight = useRef<Promise<unknown>>(undefined)
  const save = useCallback(
    (next: Answers) => {
      const saving = mutateAsync({ answers: next, version: versionOf(lastSaved.current, name) })
      inFlight.current = saving.catch(() => undefined)

      return saving
    },
    [mutateAsync, name],
  )

  // Once it is with compliance nothing more can be saved, whatever is on screen.
  const unsaved = isEditable(application) ? changed(answers, savedOf(saved)).length : 0
  // A save that failed stays failed until the answers change, rather than retrying in a loop.
  const failedOnTheseAnswers = mutation.isError && mutation.variables.answers === answers
  const changedElsewhere = isStale(mutation.error)

  // One save at a time: when it lands, the next is due if anything changed meanwhile.
  const due = unsaved > 0 && !isPending && !failedOnTheseAnswers && !changedElsewhere
  useAutosave(answers, due, save)

  return {
    saved,
    unsaved,
    saving: isPending,
    failed: mutation.isError && unsaved > 0,
    changedElsewhere,
    startFrom: (next) => {
      keep(next)
      mutation.reset()
    },
    // Waits for a save in flight first, so an older save can't land after this one and undo it.
    flush: async () => {
      await inFlight.current

      return unsaved === 0 ? saved : save(answers)
    },
  }
}
