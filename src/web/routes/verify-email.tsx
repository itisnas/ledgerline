import { createFileRoute } from '@tanstack/react-router'
import { emailChallengeQuery } from '@/web/api/auth'
import { redirectOn401 } from '@/web/features/auth/redirect-on-401'
import { VerifyEmailPage } from '@/web/features/auth/verify-email'
import { VerifyEmailLoading } from '@/web/features/auth/verify-email-frame'

export const Route = createFileRoute('/verify-email')({
  staticData: { title: 'Verify your email' },
  // Always asks the server, so a code already used never shows again.
  loader: ({ context }) =>
    redirectOn401(context.queryClient.fetchQuery({ ...emailChallengeQuery(), staleTime: 0 }), '/sign-up'),
  // The page draws at once; only where the code went waits for the challenge.
  pendingComponent: VerifyEmailLoading,
  component: VerifyEmailPage,
})
