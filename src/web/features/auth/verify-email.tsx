import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { emailChallengeQuery, resendEmailCode, verifyEmail } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { startSession } from '@/web/api/session'
import type { Me } from '@/contract'
import { Button } from '@/web/components/button'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { cn } from '@/web/lib/utils'
import { AuthLayout } from './auth-layout'
import { useCodeForm } from './use-code-form'

function useVerifyEmail() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: verifyEmail,
    onSuccess: (me: Me) => {
      startSession(queryClient, me)
      void navigate({ to: '/', search: { view: 'new-user' } })
    },
    // The sign-up has gone (for example after Reset demo data), so there is nothing to verify.
    onError: (error) => {
      if (isUnauthorized(error)) void navigate({ to: '/sign-up' })
    },
  })
}

function ResendCode({ disabled }: { disabled: boolean }) {
  const { mutate, isPending, isSuccess, isError } = useMutation({ mutationFn: resendEmailCode })

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-table text-ink-muted">
        Didn’t get it? Check your spam folder, or{' '}
        <Button
          variant="tertiary"
          className="text-table"
          loading={isPending}
          disabled={disabled}
          onClick={() => mutate()}
        >
          Resend code
        </Button>
      </p>
      {/* Space kept for the answer, so it never moves the page. */}
      <p role="status" className={cn('min-h-5 text-table', isError ? 'text-danger' : 'text-success')}>
        {isSuccess && 'We sent a new code. The old one no longer works.'}
        {isError && 'We couldn’t send a new code. Try again.'}
      </p>
    </div>
  )
}

function VerifyEmailForm({ sentTo }: { sentTo?: string }) {
  const { mutateAsync, error } = useVerifyEmail()
  const { form, incomplete } = useCodeForm(mutateAsync)

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Verify your email</h1>
        {sentTo ? (
          <p className="text-table text-ink-muted">
            We sent a 6-digit code to <span className="font-medium text-ink">{sentTo}</span>
          </p>
        ) : (
          <SkeletonLine className="w-64" />
        )}
      </div>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="code">
            {(field) => <field.CodeField label="Email code" disabled={!sentTo} />}
          </form.AppField>
          <p role="alert" className="form-error">
            {error && !isUnauthorized(error) && 'We couldn’t check the code. Try again.'}
          </p>
          <form.SubmitButton busy="Verifying…" disabled={incomplete}>
            Verify email
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <ResendCode disabled={!sentTo} />
    </AuthLayout>
  )
}

export function VerifyEmailPage() {
  const { data: challenge } = useSuspenseQuery(emailChallengeQuery())

  return <VerifyEmailForm sentTo={challenge.codeSentTo} />
}

/** The page while the challenge loads: everything but where the code went, and nothing to type or resend yet. */
export function VerifyEmailLoading() {
  return (
    <LoadingRegion what="verify email">
      <VerifyEmailForm />
    </LoadingRegion>
  )
}
