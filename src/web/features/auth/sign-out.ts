import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { signOut } from '@/web/api/auth'
import { useForgetSession } from '@/web/api/session'
import { toastOnFailure } from '@/web/api/query-client'

/**
 * Ends the session and opens the sign-in page. The user's data is forgotten only once that page shows, so the shell
 * never asks for it again on its way out. A failure says so and leaves them where they were.
 */
export function useSignOut() {
  const forgetSession = useForgetSession()
  const navigate = useNavigate()

  const signingOut = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      await navigate({ to: '/sign-in' })
      forgetSession()
    },
    meta: toastOnFailure('We couldn’t sign you out. Try again.'),
  })

  return () => signingOut.mutate()
}
