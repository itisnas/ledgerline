import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { mfaChallengeQuery, verifyCode } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { startSession } from '@/web/api/session'
import type { Me } from '@/contract'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { AuthLayout } from './auth-layout'
import { useCodeForm } from './use-code-form'

/** Compliance staff work in the console; clients start on the global dashboard (spec: flows). */
const HOME = { client: '/', compliance: '/compliance' } as const

function useVerifyCode() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: verifyCode,
    onSuccess: (me: Me) => {
      startSession(queryClient, me)
      void navigate({ to: HOME[me.kind] })
    },
    // The password step has gone (for example after Reset demo data), so there is nothing to verify.
    onError: (error) => {
      if (isUnauthorized(error)) void navigate({ to: '/sign-in' })
    },
  })
}

function MfaForm({ sentTo }: { sentTo?: string }) {
  const { mutateAsync, error } = useVerifyCode()
  const { form, incomplete } = useCodeForm(mutateAsync)

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Two-step verification</h1>
        {sentTo ? <p className="text-ink-muted">We sent a code to {sentTo}</p> : <SkeletonLine size="body" className="w-56" />}
      </div>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="code">{(field) => <field.CodeField label="Verification code" disabled={!sentTo} />}</form.AppField>
          <p role="alert" className="form-error">
            {error && !isUnauthorized(error) && 'We couldn’t check the code. Try again.'}
          </p>
          <form.SubmitButton busy="Verifying…" disabled={incomplete}>
            Verify
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
    </AuthLayout>
  )
}

export function MfaPage() {
  const { data: challenge } = useSuspenseQuery(mfaChallengeQuery())

  return <MfaForm sentTo={challenge.codeSentTo} />
}

/** The page while the challenge loads: everything but where the code went, and nothing to type into yet. */
export function MfaLoading() {
  return (
    <LoadingRegion what="two-step verification">
      <MfaForm />
    </LoadingRegion>
  )
}
