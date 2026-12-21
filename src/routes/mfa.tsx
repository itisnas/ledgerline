import { createFileRoute } from '@tanstack/react-router'
import { mfaChallengeQuery } from '@/api/auth'
import { redirectOn401 } from '@/lib/redirect-on-401'
import { MfaPage } from '@/pages/auth/mfa'

export const Route = createFileRoute('/mfa')({
  staticData: { title: 'Two-step verification' },
  // Always asks the server, so a challenge already used never shows again.
  loader: ({ context }) => redirectOn401(context.queryClient.fetchQuery({ ...mfaChallengeQuery(), staleTime: 0 }), '/sign-in'),
  component: MfaPage,
})
