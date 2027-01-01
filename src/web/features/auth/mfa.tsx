import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { mfaChallengeQuery, verifyCode } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { HOME, useStartSession } from '@/web/api/session'
import type { Me } from '@/contract'
import { MfaFrame } from './mfa-frame'
import { useCodeForm } from './use-code-form'

function useVerifyCode() {
  const startSession = useStartSession()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: verifyCode,
    onSuccess: (me: Me) => {
      startSession(me)
      void navigate({ to: HOME[me.kind] })
    },
    // The password step has gone (for example after Reset demo data), so there is nothing to verify.
    onError: (error) => {
      if (isUnauthorized(error)) void navigate({ to: '/sign-in' })
    },
  })
}

function MfaForm({ sentTo }: { sentTo: string }) {
  const { mutateAsync, error } = useVerifyCode()
  const { form, incomplete } = useCodeForm(mutateAsync)

  return (
    <MfaFrame sentTo={sentTo}>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="code">{(field) => <field.CodeField label="Verification code" />}</form.AppField>
          <p role="alert" className="form-error">
            {error && !isUnauthorized(error) && 'We couldn’t check the code. Try again.'}
          </p>
          <form.SubmitButton busy="Verifying…" disabled={incomplete}>
            Verify
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
    </MfaFrame>
  )
}

export function MfaPage() {
  const { data: challenge } = useSuspenseQuery(mfaChallengeQuery())

  return <MfaForm sentTo={challenge.codeSentTo} />
}
