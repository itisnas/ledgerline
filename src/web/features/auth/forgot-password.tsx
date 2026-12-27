import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useReducer } from 'react'
import { sendResetLink } from '@/web/api/auth'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { ResetLinkRequest } from '@/contract'
import { AuthLayout } from './auth-layout'

/** Back from "Try another", the form is shown again: focus goes to the email, where the change is made. */
type Step = 'form' | 'sent' | 'another-email'

interface ResetFormProps {
  email: string
  focusEmail: boolean
  onSent: (email: string) => void
}

interface LinkSentProps {
  email: string
  onTryAnother: () => void
}

/**
 * Focus follows the swap of form and confirmation, so keyboard and screen reader users aren't left on the page body.
 */
const focusOnMount = (element: HTMLElement | null) => element?.focus()

function ResetForm({ email, focusEmail, onSent }: ResetFormProps) {
  const { mutateAsync, isError } = useMutation({ mutationFn: sendResetLink })
  const form = useAppForm({
    defaultValues: { email },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ResetLinkRequest },
    // A failed send says so above the button and keeps the email, so the form only waits for it to finish.
    onSubmit: ({ value }) =>
      mutateAsync(value.email)
        .then(() => onSent(value.email))
        .catch(() => undefined),
  })

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Reset your password</h1>
        <p className="text-table text-ink-muted">
          Enter your work email and we’ll send you a link to choose a new password.
        </p>
      </div>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="email">
            {(field) => (
              <field.TextField
                label="Work email"
                type="email"
                autoComplete="email"
                required
                ref={focusEmail ? focusOnMount : undefined}
              />
            )}
          </form.AppField>
          <p role="alert" className="form-error">
            {isError && 'We couldn’t send the link. Try again.'}
          </p>
          <form.SubmitButton busy="Sending…">Send reset link</form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <p className="text-table text-ink-muted">
        Remembered it?{' '}
        <Link to="/sign-in" className="link">
          Back to sign in
        </Link>
      </p>
    </>
  )
}

function LinkSent({ email, onTryAnother }: LinkSentProps) {
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 ref={focusOnMount} tabIndex={-1} className="font-serif text-page font-semibold outline-none">
          Check your email
        </h1>
        <p role="status" className="text-table text-ink-muted">
          If an account exists for <span className="font-medium text-ink">{email}</span>, we’ve sent a link.
        </p>
      </div>
      <Link to="/sign-in" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
        Back to sign in
      </Link>
      <p className="text-table text-ink-muted">
        Wrong email?{' '}
        <Button variant="tertiary" className="text-table" onClick={onTryAnother}>
          Try another
        </Button>
      </p>
    </>
  )
}

type ResetState = { step: Step; email: string }

type ResetEvent = { type: 'sent'; email: string } | { type: 'try-another' }

/** Sending sets the email and the step at once, so they are one state. */
function resetAfter(state: ResetState, event: ResetEvent): ResetState {
  if (event.type === 'sent') return { step: 'sent', email: event.email }

  return { ...state, step: 'another-email' }
}

/** `email` is whatever was typed on sign-in, so it needn't be typed twice. */
export function ForgotPasswordPage({ email: typedOnSignIn }: { email: string }) {
  const [{ step, email }, tell] = useReducer(resetAfter, { step: 'form', email: typedOnSignIn })

  return (
    <AuthLayout>
      {step === 'sent' ? (
        <LinkSent email={email} onTryAnother={() => tell({ type: 'try-another' })} />
      ) : (
        <ResetForm
          email={email}
          focusEmail={step === 'another-email'}
          onSent={(sentTo) => tell({ type: 'sent', email: sentTo })}
        />
      )}
    </AuthLayout>
  )
}
