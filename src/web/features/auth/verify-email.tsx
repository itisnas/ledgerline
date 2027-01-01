import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { emailChallengeQuery, verifyEmail } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { useStartSession } from '@/web/api/session'
import type { Me } from '@/contract'
import { useCodeForm } from './use-code-form'
import { VerifyEmailFrame } from './verify-email-frame'

function useVerifyEmail() {
  const startSession = useStartSession()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: verifyEmail,
    onSuccess: (me: Me) => {
      startSession(me)
      void navigate({ to: '/', search: { view: 'new-user' } })
    },
    // The sign-up has gone (for example after Reset demo data), so there is nothing to verify.
    onError: (error) => {
      if (isUnauthorized(error)) void navigate({ to: '/sign-up' })
    },
  })
}

function VerifyEmailForm({ sentTo }: { sentTo: string }) {
  const { mutateAsync, error } = useVerifyEmail()
  const { form, incomplete } = useCodeForm(mutateAsync)

  return (
    <VerifyEmailFrame sentTo={sentTo}>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="code">{(field) => <field.CodeField label="Email code" />}</form.AppField>
          <p role="alert" className="form-error">
            {error && !isUnauthorized(error) && 'We couldn’t check the code. Try again.'}
          </p>
          <form.SubmitButton busy="Verifying…" disabled={incomplete}>
            Verify email
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
    </VerifyEmailFrame>
  )
}

export function VerifyEmailPage() {
  const { data: challenge } = useSuspenseQuery(emailChallengeQuery())

  return <VerifyEmailForm sentTo={challenge.codeSentTo} />
}
