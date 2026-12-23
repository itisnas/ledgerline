import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useStoreSavedApplication } from './api'
import { apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'
import { toastOnFailure } from '@/web/api/query-client'

/** Starts a Draft for a new entity and opens its overview. `onStarted` runs first, e.g. to close a popover. */
export function useStartApplication(onStarted?: () => void) {
  const storeSaved = useStoreSavedApplication()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.startApplication, undefined),
    onSuccess: (started) => {
      storeSaved(started)
      onStarted?.()

      return navigate({ to: '/onboarding/$appId', params: { appId: started.id } })
    },
    meta: toastOnFailure('We couldn’t start a new entity. Try again.'),
  })
}
