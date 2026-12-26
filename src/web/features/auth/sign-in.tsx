import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { signIn } from '@/web/api/auth'
import { isUnauthorized } from '@/web/api/client'
import { z } from 'zod'
import { DEMO_EMAIL, DEMO_PASSWORD, type SignInRequest } from '@/contract'
import { Button } from '@/web/components/button'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useStore } from '@/web/components/form-context'
import { AuthLayout } from './auth-layout'

/** Wrong credentials say so; anything else (an outage) asks to try again. */
function errorMessage(error: Error) {
  return isUnauthorized(error) ? error.message : 'We couldn’t sign you in. Try again.'
}

function useSignIn() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: signIn,
    onSuccess: () => navigate({ to: '/mfa' }),
  })
}

/**
 * What the form asks for before sending. The API takes any strings and answers wrong ones with "wrong details",
 * so these are the form's own checks; spaces around an email are fine, as the API ignores them.
 */
const SignInFields = z.object({
  email: z.string().trim().pipe(z.email('Enter an email address')),
  password: z.string().min(1, 'Enter your password'),
})

const DEMO_ACCOUNTS = [
  { label: 'Sign in as Andrew (client)', email: DEMO_EMAIL.andrew },
  { label: 'Sign in as Nadia (compliance)', email: DEMO_EMAIL.nadia },
]

function DemoSignIn({ onSignIn, disabled }: { onSignIn: (request: SignInRequest) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1 border-t border-line pt-5">
      <span className="text-caption text-ink-muted">Demo</span>
      {DEMO_ACCOUNTS.map(({ label, email }) => (
        <Button
          key={email}
          variant="tertiary"
          className="px-0!"
          disabled={disabled}
          onClick={() => onSignIn({ email, password: DEMO_PASSWORD })}
        >
          {label}
        </Button>
      ))}
    </div>
  )
}

export function SignInPage() {
  const { mutate, mutateAsync, isPending, error } = useSignIn()
  const form = useAppForm({
    defaultValues: { email: DEMO_EMAIL.andrew, password: DEMO_PASSWORD },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: SignInFields },
    // A failed sign-in shows its error above the button, so the form only waits for it to finish.
    onSubmit: ({ value }) => mutateAsync(value).catch(() => undefined),
  })
  const email = useStore(form.store, (state) => state.values.email)

  return (
    <AuthLayout>
      <h1 className="font-serif text-page font-semibold">Sign in</h1>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="email">
            {(field) => <field.TextField label="Email" type="email" autoComplete="email" required />}
          </form.AppField>
          <form.AppField name="password">
            {(field) => <field.TextField label="Password" type="password" autoComplete="current-password" required />}
          </form.AppField>
          <Link to="/forgot-password" search={email ? { email } : {}} className="link self-start text-table">
            Forgot password?
          </Link>
          <p role="alert" className="form-error">
            {error && errorMessage(error)}
          </p>
          <form.SubmitButton busy="Signing in…" pending={isPending}>
            Sign in
          </form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <p className="text-table text-ink-muted">
        New to Ledgerline?{' '}
        <Link to="/sign-up" className="link">
          Create an account
        </Link>
      </p>
      <DemoSignIn onSignIn={mutate} disabled={isPending} />
    </AuthLayout>
  )
}
