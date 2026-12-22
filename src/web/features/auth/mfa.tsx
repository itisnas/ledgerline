import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { mfaChallengeQuery, verifyCode } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { startSession } from '@/web/api/session'
import type { Me } from '@/contract'
import { CodeInput } from '@/web/components/code-input'
import { Button } from '@/web/components/button'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { AuthLayout } from './auth-layout'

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
  const [code, setCode] = useState('')
  const { mutate, isPending, error } = useVerifyCode()

  function submit(event: FormEvent) {
    event.preventDefault()
    mutate(code)
  }

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Two-step verification</h1>
        {sentTo ? <p className="text-ink-muted">We sent a code to {sentTo}</p> : <SkeletonLine size="body" className="w-56" />}
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <CodeInput label="Verification code" onChange={setCode} onComplete={mutate} disabled={isPending || !sentTo} />
        <p role="alert" className="form-error">
          {error && !isUnauthorized(error) && 'We couldn’t check the code. Try again.'}
        </p>
        <Button type="submit" size="lg" loading={isPending} disabled={code.length < 6}>
          {isPending ? 'Verifying…' : 'Verify'}
        </Button>
      </form>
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
