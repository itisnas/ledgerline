import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { signOut } from '@/web/api/auth'
import { isDataQuery } from '@/web/api/session'

/**
 * Ends the session and opens the sign-in page. The user's data is forgotten only once that page shows, so the shell
 * never asks for it again on its way out. A failure says so and leaves them where they were.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  const signingOut = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      await navigate({ to: '/sign-in' })
      queryClient.removeQueries({ predicate: isDataQuery })
    },
    onError: () => toast.error('We couldn’t sign you out. Try again.'),
  })

  return () => signingOut.mutate()
}
