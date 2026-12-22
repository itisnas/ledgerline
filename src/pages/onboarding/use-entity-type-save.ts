import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { applicationQuery, applicationsQuery } from '@/api/applications'
import { apiClient } from '@/api/client'
import { endpoints, type Application, type EntityTypeAnswers } from '@/api/contract'
import { entitiesQuery } from '@/api/entities'
import { applicableAnswers, changedAnswers } from '@/api/entity-type'

/** How long the answers sit still before they save on their own. */
const AUTOSAVE_DELAY_MS = 800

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

/** Saves Entity type's answers a moment after they change, and on demand. */
export function useEntityTypeSave(application: Application, onScreen: EntityTypeAnswers): SectionSave {
  const [saved, setSaved] = useState(application)
  const answers = useMemo(() => applicableAnswers(onScreen), [onScreen])
  const mutation = useSaveMutation(application.id, setSaved)
  const unsaved = changedAnswers(answers, saved.entityType).length
  const { mutateAsync, isPending } = mutation
  // A save that failed stays failed until the answers change, rather than retrying in a loop.
  const failedOnTheseAnswers = mutation.isError && mutation.variables === answers

  const inFlight = useRef<Promise<unknown>>(undefined)
  const save = useCallback(
    (next: EntityTypeAnswers) => {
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

function useSaveMutation(id: string, onSaved: (application: Application) => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (answers: EntityTypeAnswers) => apiClient.send(endpoints.saveEntityType, answers, { params: { id } }),
    onSuccess: (application) => {
      onSaved(application)
      queryClient.setQueryData(applicationQuery(id).queryKey, application)
      void queryClient.invalidateQueries({ queryKey: applicationsQuery().queryKey, exact: true })
      void queryClient.invalidateQueries({ queryKey: entitiesQuery().queryKey })
    },
  })
}
