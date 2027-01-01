import { useMutation } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { resendEmailCode } from '@/web/api/auth'
import { Button } from '@/web/components/button'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { cn } from '@/web/lib/utils'
import { AuthLayout } from './auth-layout'
import { CodeFormSkeleton } from './code-form-skeleton'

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

/** The page around its form. `sentTo` is missing until the challenge is here, with nothing to resend yet. */
export function VerifyEmailFrame({ sentTo, children }: { sentTo?: string; children: ReactNode }) {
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
      {children}
      <ResendCode disabled={!sentTo} />
    </AuthLayout>
  )
}

/** The page while the challenge loads: everything but where the code went, and nothing to type or resend yet. */
export function VerifyEmailLoading() {
  return (
    <LoadingRegion what="verify email">
      <VerifyEmailFrame>
        <CodeFormSkeleton label="Email code" submit="Verify email" />
      </VerifyEmailFrame>
    </LoadingRegion>
  )
}
