import { createFileRoute } from '@tanstack/react-router'
import { mfaChallengeQuery } from '@/web/api/auth'
import { redirectOn401 } from '@/web/lib/redirect-on-401'
import { MfaLoading, MfaPage } from '@/web/pages/auth/mfa'

export const Route = createFileRoute('/mfa')({
  staticData: { title: 'Two-step verification' },
  // Always asks the server, so a challenge already used never shows again.
  loader: ({ context }) => redirectOn401(context.queryClient.fetchQuery({ ...mfaChallengeQuery(), staleTime: 0 }), '/sign-in'),
  // The page draws at once; only where the code went waits for the challenge.
  pendingComponent: MfaLoading,
  component: MfaPage,
})
