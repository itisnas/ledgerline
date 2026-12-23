import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { applicationQuery, applicationsQuery } from '../api'
import type { Application } from '@/contract'
import { entitiesQuery } from '@/web/api/entities'

/** How long the answers sit still before they save on their own. */
const AUTOSAVE_DELAY_MS = 800

/** What a section tells the save hook: how its answers are kept, compared and sent. */
export type SectionAnswers<Answers> = {
  /** The answers as the application holds them. */
  savedOf: (application: Application) => Answers
  /** The answers as they are kept, e.g. without those that don't apply. */
  applicable: (answers: Answers) => Answers
  /** The questions on screen whose answers differ between two sets. */
  changed: (on: Answers, saved: Answers) => string[]
  send: (id: string, answers: Answers) => Promise<Application>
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

/** After a save: the application as saved, and the lists that show it (Applications, entities) fetched again. */
export function useStoreSavedApplication() {
  const queryClient = useQueryClient()

  return (application: Application) => {
    queryClient.setQueryData(applicationQuery(application.id).queryKey, application)
    void queryClient.invalidateQueries({ queryKey: applicationsQuery().queryKey, exact: true })
    void queryClient.invalidateQueries({ queryKey: entitiesQuery().queryKey })
  }
}

function useSaveMutation<Answers>(
  id: string,
  send: (id: string, answers: Answers) => Promise<Application>,
  onSaved: (application: Application) => void,
) {
  const storeSaved = useStoreSavedApplication()

  return useMutation({
    mutationFn: (answers: Answers) => send(id, answers),
    onSuccess: (application) => {
      onSaved(application)
      storeSaved(application)
    },
  })
}

/** Saves a section's answers a moment after they change, and on demand. */
export function useSectionSave<Answers>(
  application: Application,
  onScreen: Answers,
  section: SectionAnswers<Answers>,
): SectionSave {
  const [saved, setSaved] = useState(application)
  const { applicable, changed, savedOf } = section
  const answers = useMemo(() => applicable(onScreen), [applicable, onScreen])
  const mutation = useSaveMutation(application.id, section.send, setSaved)
  const unsaved = changed(answers, savedOf(saved)).length
  const { mutateAsync, isPending } = mutation
  // A save that failed stays failed until the answers change, rather than retrying in a loop.
  const failedOnTheseAnswers = mutation.isError && mutation.variables === answers

  const inFlight = useRef<Promise<unknown>>(undefined)
  const save = useCallback(
    (next: Answers) => {
      const saving = mutateAsync(next)
      inFlight.current = saving.catch(() => undefined)

      return saving
    },
    [mutateAsync],
  )

  useEffect(() => {
    // One save at a time: when it lands, this runs again and saves whatever changed meanwhile.
    if (unsaved === 0 || isPending || failedOnTheseAnswers) return

    const timer = setTimeout(() => save(answers).catch(() => undefined), AUTOSAVE_DELAY_MS)

    return () => clearTimeout(timer)
  }, [answers, unsaved, isPending, failedOnTheseAnswers, save])

  return {
    saved,
    unsaved,
    saving: isPending,
    failed: mutation.isError && unsaved > 0,
    // Waits for a save in flight first, so an older save can't land after this one and undo it.
    flush: async () => {
      await inFlight.current

      return unsaved === 0 ? saved : save(answers)
    },
  }
}
