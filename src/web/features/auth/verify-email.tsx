import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { emailChallengeQuery, resendEmailCode, verifyEmail } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { startSession } from '@/web/api/session'
import type { Me } from '@/contract'
import { CodeInput } from '@/web/components/code-input'
import { Button } from '@/web/components/button'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { cn } from '@/web/lib/utils'
import { AuthLayout } from './auth-layout'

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
        <Button variant="tertiary" className="text-table" loading={isPending} disabled={disabled} onClick={() => mutate()}>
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
  const [code, setCode] = useState('')
  const { mutate, isPending, error } = useVerifyEmail()

  function submit(event: FormEvent) {
    event.preventDefault()
    mutate(code)
  }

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
      <form onSubmit={submit} className="flex flex-col gap-4">
        <CodeInput label="Email code" onChange={setCode} onComplete={mutate} disabled={isPending || !sentTo} />
        <p role="alert" className="form-error">
          {error && !isUnauthorized(error) && 'We couldn’t check the code. Try again.'}
        </p>
        <Button type="submit" size="lg" loading={isPending} disabled={code.length < 6}>
          {isPending ? 'Verifying…' : 'Verify email'}
        </Button>
      </form>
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
