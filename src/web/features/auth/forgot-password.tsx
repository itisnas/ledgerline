import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { sendResetLink } from '@/web/api/auth'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import { TextField } from '@/web/components/text-field'
import { AuthLayout } from './auth-layout'

/** Back from "Try another", the form is shown again: focus goes to the email, where the change is made. */
type Step = 'form' | 'sent' | 'another-email'

type ResetFormProps = {
  email: string
  focusEmail: boolean
  onEmailChange: (email: string) => void
  onSent: () => void
}

type LinkSentProps = {
  email: string
  onTryAnother: () => void
}

/** Focus follows the swap of form and confirmation, so keyboard and screen reader users aren't left on the page body. */
const focusOnMount = (element: HTMLElement | null) => element?.focus()

function ResetForm({ email, focusEmail, onEmailChange, onSent }: ResetFormProps) {
  const { mutate, isPending, isError } = useMutation({ mutationFn: sendResetLink, onSuccess: onSent })

  function submit(event: FormEvent) {
    event.preventDefault()
    mutate(email)
  }

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Reset your password</h1>
        <p className="text-table text-ink-muted">Enter your work email and we’ll send you a link to choose a new password.</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField
          label="Work email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          ref={focusEmail ? focusOnMount : undefined}
        />
        <p role="alert" className="form-error">
          {isError && 'We couldn’t send the link. Try again.'}
        </p>
        <Button type="submit" size="lg" loading={isPending}>
          {isPending ? 'Sending…' : 'Send reset link'}
        </Button>
      </form>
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

/** `email` is whatever was typed on sign-in, so it needn't be typed twice. */
export function ForgotPasswordPage({ email: typedOnSignIn }: { email: string }) {
  const [email, setEmail] = useState(typedOnSignIn)
  const [step, setStep] = useState<Step>('form')

  return (
    <AuthLayout>
      {step === 'sent' ? (
        <LinkSent email={email} onTryAnother={() => setStep('another-email')} />
      ) : (
        <ResetForm email={email} focusEmail={step === 'another-email'} onEmailChange={setEmail} onSent={() => setStep('sent')} />
      )}
    </AuthLayout>
  )
}
