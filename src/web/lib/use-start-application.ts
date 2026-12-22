import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { applicationQuery, applicationsQuery } from '@/web/api/applications'
import { apiClient } from '@/web/api/client'
import { endpoints } from '@/contract'
import { entitiesQuery } from '@/web/api/entities'

/** Starts a Draft for a new entity and opens its overview. `onStarted` runs first, e.g. to close a popover. */
export function useStartApplication(onStarted?: () => void) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.startApplication, undefined),
    onSuccess: (started) => {
      queryClient.setQueryData(applicationQuery(started.id).queryKey, started)
      void queryClient.invalidateQueries({ queryKey: applicationsQuery().queryKey, exact: true })
      void queryClient.invalidateQueries({ queryKey: entitiesQuery().queryKey })
      onStarted?.()

      return navigate({ to: '/onboarding/$appId', params: { appId: started.id } })
    },
    onError: () => toast.error('We couldn’t start a new entity. Try again.'),
  })
}
