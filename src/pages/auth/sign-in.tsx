import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useState, type FormEvent } from 'react'
import { signIn } from '@/api/auth'
import { ApiError } from '@/api/client'
import { DEMO_EMAIL, DEMO_PASSWORD, type SignInRequest } from '@/api/contract'
import { TextField } from '@/components/text-field'
import { Button } from '@/components/ui/button'
import { AuthLayout } from './auth-layout'

/** Wrong credentials say so; anything else (an outage) asks to try again. */
function errorMessage(error: Error) {
  return error instanceof ApiError && error.status === 401 ? error.message : 'We couldn’t sign you in. Try again.'
}

function useSignIn() {
  const navigate = useNavigate()
  return useMutation({
    mutationFn: signIn,
    onSuccess: () => navigate({ to: '/mfa' }),
  })
}

const DEMO_ACCOUNTS = [
  { label: 'Sign in as Andrew (client)', email: DEMO_EMAIL.andrew },
  { label: 'Sign in as Nadia (compliance)', email: DEMO_EMAIL.nadia },
]

function DemoSignIn({ onSignIn, disabled }: { onSignIn: (request: SignInRequest) => void; disabled: boolean }) {
  return (
    <div className="flex flex-col items-start gap-1 border-t border-line pt-5">
      <span className="text-caption text-ink-muted">Demo</span>
      {DEMO_ACCOUNTS.map(({ label, email }) => (
        <Button key={email} variant="tertiary" className="px-0!" disabled={disabled} onClick={() => onSignIn({ email, password: DEMO_PASSWORD })}>
          {label}
        </Button>
      ))}
    </div>
  )
}

export function SignInPage() {
  const [email, setEmail] = useState(DEMO_EMAIL.andrew)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const { mutate, isPending, error } = useSignIn()

  function submit(event: FormEvent) {
    event.preventDefault()
    mutate({ email, password })
  }

  return (
    <AuthLayout>
      <h1 className="font-serif text-page font-semibold">Sign in</h1>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Link to="/forgot-password" className="link self-start text-table">
          Forgot password?
        </Link>
        {/* Space kept for the error, so it never pushes the button down. */}
        <p role="alert" className="min-h-[18px] text-caption text-danger">
          {error && errorMessage(error)}
        </p>
        <Button type="submit" size="lg" loading={isPending}>
          {isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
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
