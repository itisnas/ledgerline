import type { ReactNode } from 'react'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { AuthLayout } from './auth-layout'
import { CodeFormSkeleton } from './code-form-skeleton'

/** The page around its form. `sentTo` is missing until the challenge is here. */
export function MfaFrame({ sentTo, children }: { sentTo?: string; children: ReactNode }) {
  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Two-step verification</h1>
        {sentTo ? (
          <p className="text-ink-muted">We sent a code to {sentTo}</p>
        ) : (
          <SkeletonLine size="body" className="w-56" />
        )}
      </div>
      {children}
    </AuthLayout>
  )
}

/** The page while the challenge loads: everything but where the code went, and nothing to type into yet. */
export function MfaLoading() {
  return (
    <LoadingRegion what="two-step verification">
      <MfaFrame>
        <CodeFormSkeleton label="Verification code" submit="Verify" />
      </MfaFrame>
    </LoadingRegion>
  )
}
