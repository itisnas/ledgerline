import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { endpoints, type UserKind } from '@/contract'
import { apiClient } from '@/web/api/client'
import { HOME, meQuery, startSession } from '@/web/api/session'

/** From each side, the other one and the words for going there (spec: avatar menu and Demo controls). */
const OTHER_SIDE: Record<UserKind, { mode: UserKind; label: string }> = {
  client: { mode: 'compliance', label: 'Switch to Compliance console' },
  compliance: { mode: 'client', label: 'Switch to client app' },
}

/**
 * The presenter's jump between the client app (as Andrew) and the Compliance console (as Nadia): the other side's
 * user is signed in, the last one's data forgotten, and their home page opened. Undefined while nobody is known to be
 * signed in (the backend is down as the app loads), so Demo controls still open to bring it back.
 */
export function useSwitchSides() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { data: me } = useQuery(meQuery())
  const other = me && OTHER_SIDE[me.kind]

  const switching = useMutation({
    mutationFn: (mode: UserKind) => apiClient.send(endpoints.switchDemoMode, { mode }),
    onSuccess: (signedIn) => {
      startSession(queryClient, signedIn)
      void navigate({ to: HOME[signedIn.kind] })
    },
    onError: () => toast.error('We couldn’t switch sides. Try again.'),
  })

  if (!other) return undefined

  // A failure has said so in its toast; the promise only says whether the switch happened.
  const switchSides = () =>
    switching.mutateAsync(other.mode).then(
      () => true,
      () => false,
    )

  return { label: other.label, switchSides, pending: switching.isPending }
}
