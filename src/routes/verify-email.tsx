import { createFileRoute } from '@tanstack/react-router'
import { emailChallengeQuery } from '@/api/auth'
import { redirectOn401 } from '@/lib/redirect-on-401'
import { VerifyEmailPage } from '@/pages/auth/verify-email'

export const Route = createFileRoute('/verify-email')({
  staticData: { title: 'Verify your email' },
  // Always asks the server, so a code already used never shows again.
  loader: ({ context }) => redirectOn401(context.queryClient.fetchQuery({ ...emailChallengeQuery(), staleTime: 0 }), '/sign-up'),
  component: VerifyEmailPage,
})
