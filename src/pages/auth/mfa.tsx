import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { mfaChallengeQuery, verifyCode } from '@/api/auth'
import { ApiError } from '@/api/client'
import { sessionKeys } from '@/api/session'
import type { Me } from '@/api/contract'
import { CodeInput } from '@/components/code-input'
import { Button } from '@/components/ui/button'
import { AuthLayout } from './auth-layout'

/** Compliance staff work in the console; clients start on the global dashboard (spec: flows). */
const HOME = { client: '/', compliance: '/compliance' } as const

const isSignInGone = (error: Error) => error instanceof ApiError && error.status === 401

function useVerifyCode() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: verifyCode,
    onSuccess: (me: Me) => {
      queryClient.setQueryData(sessionKeys.me, me)
      void navigate({ to: HOME[me.kind] })
    },
    // The password step has gone (for example after Reset demo data), so there is nothing to verify.
    onError: (error) => {
      if (isSignInGone(error)) void navigate({ to: '/sign-in' })
    },
  })
}

export function MfaPage() {
  const { data: challenge } = useSuspenseQuery(mfaChallengeQuery())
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
        <p className="text-ink-muted">We sent a code to {challenge.codeSentTo}</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <CodeInput label="Verification code" onChange={setCode} onComplete={mutate} disabled={isPending} />
        {/* Space kept for the error, so it never pushes the button down. */}
        <p role="alert" className="min-h-[18px] text-caption text-danger">
          {error && !isSignInGone(error) && 'We couldn’t check the code. Try again.'}
        </p>
        <Button type="submit" size="lg" loading={isPending} disabled={code.length < 6}>
          {isPending ? 'Verifying…' : 'Verify'}
        </Button>
      </form>
    </AuthLayout>
  )
}
