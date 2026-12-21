import { createFileRoute } from '@tanstack/react-router'
import { mfaChallengeQuery } from '@/api/auth'
import { signInOn401 } from '@/lib/sign-in-on-401'
import { MfaPage } from '@/pages/auth/mfa'

export const Route = createFileRoute('/mfa')({
  staticData: { title: 'Two-step verification' },
  // Always asks the server, so a challenge already used never shows again.
  loader: ({ context }) => signInOn401(context.queryClient.fetchQuery({ ...mfaChallengeQuery(), staleTime: 0 })),
  component: MfaPage,
})
