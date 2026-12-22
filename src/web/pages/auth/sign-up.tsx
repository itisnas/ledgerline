import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useId, useState, type FormEvent } from 'react'
import { signUp } from '@/web/api/auth'
import { ApiError } from '@/web/api/client'
import { DEMO_EMAIL, PASSWORD_MIN_LENGTH } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { Field, FieldDescription, FieldLabel } from '@/web/components/field'
import { Input } from '@/web/components/input'
import { TextField } from '@/web/components/text-field'
import { Button } from '@/web/components/button'
import { PhoneField } from '@/web/components/phone-field'
import { DIALLING_CODES } from '@/domain/countries'
import { passwordStrength, type PasswordStrength } from '@/web/lib/password-strength'
import { cn } from '@/web/lib/utils'
import { AuthLayout } from './auth-layout'

/** The demo's first-time user (spec: seed data). */
const SAM = { name: 'Sam Patel', email: DEMO_EMAIL.sam, mobile: '7700 900318', password: 'northlight-2026' }

/** Taken emails say so; anything else (an outage) asks to try again. */
function errorMessage(error: Error) {
  if (error instanceof ApiError && error.status === 409) return `${error.message} Sign in instead.`

  return 'We couldn’t create your account. Try again.'
}

function useSignUp() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: signUp,
    onSuccess: () => navigate({ to: '/verify-email' }),
  })
}

export function SignUpPage() {
  const [name, setName] = useState(SAM.name)
  const [email, setEmail] = useState(SAM.email)
  const [countryCode, setCountryCode] = useState(DIALLING_CODES[0].value)
  const [mobile, setMobile] = useState(SAM.mobile)
  const [password, setPassword] = useState(SAM.password)
  const { mutate, isPending, error } = useSignUp()

  function submit(event: FormEvent) {
    event.preventDefault()
    // The terms box is required, so the form only submits once it is ticked.
    mutate({ name, email, phone: `${countryCode} ${mobile}`, password, acceptedTerms: true })
  }

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Create your account</h1>
        <p className="text-table text-ink-muted">Open business accounts for your company in a few steps.</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Full name" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Work email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <MobileField countryCode={countryCode} onCountryCode={setCountryCode} mobile={mobile} onMobile={setMobile} />
        <PasswordField value={password} onChange={setPassword} />
        <TermsField />
        <p role="alert" className="form-error">
          {error && errorMessage(error)}
        </p>
        <Button type="submit" size="lg" loading={isPending}>
          {isPending ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="text-table text-ink-muted">
        Already have an account?{' '}
        <Link to="/sign-in" className="link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}

type MobileFieldProps = {
  countryCode: string
  onCountryCode: (code: string) => void
  mobile: string
  onMobile: (mobile: string) => void
}

function MobileField({ countryCode, onCountryCode, mobile, onMobile }: MobileFieldProps) {
  return (
    <PhoneField
      id={useId()}
      label="Mobile number"
      help="We text a code here when you sign in."
      code={countryCode}
      onCode={onCountryCode}
      number={mobile}
      onNumber={onMobile}
      autoComplete="tel-national"
      required
    />
  )
}

/** Meter segments filled, and the rating's colour on the meter and its words. The rating is always written too. */
const METER: Record<PasswordStrength, { filled: number; tone: string; text: string }> = {
  Weak: { filled: 1, tone: 'bg-danger', text: 'text-danger' },
  Fair: { filled: 2, tone: 'bg-warning', text: 'text-warning' },
  Good: { filled: 3, tone: 'bg-success', text: 'text-success' },
  Strong: { filled: 4, tone: 'bg-success', text: 'text-success' },
}

function PasswordField({ value, onChange }: { value: string; onChange: (password: string) => void }) {
  const id = useId()
  const strength = passwordStrength(value)

  return (
    <Field>
      <FieldLabel htmlFor={id}>Password</FieldLabel>
      <Input
        id={id}
        type="password"
        autoComplete="new-password"
        required
        minLength={PASSWORD_MIN_LENGTH}
        aria-describedby={`${id}-help ${id}-strength`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <StrengthMeter strength={strength} />
      <div className="flex justify-between gap-3 text-caption">
        <FieldDescription id={`${id}-help`} className="mt-0">
          At least {PASSWORD_MIN_LENGTH} characters. A phrase is easiest to remember.
        </FieldDescription>
        <span id={`${id}-strength`} className={cn('shrink-0 font-medium', strength && METER[strength].text)}>
          {strength && `${strength} password`}
        </span>
      </div>
    </Field>
  )
}

function StrengthMeter({ strength }: { strength: PasswordStrength | null }) {
  const meter = strength ? METER[strength] : { filled: 0, tone: '' }

  return (
    <div aria-hidden="true" className="flex gap-1">
      {[0, 1, 2, 3].map((segment) => (
        <span key={segment} className={cn('h-1 flex-1 rounded-full bg-neutral-bg', segment < meter.filled && meter.tone)} />
      ))}
    </div>
  )
}

function TermsField() {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-table">
      <Checkbox required className="mt-0.5" />
      {/* Plain text until Legal (slice 8.6) has pages to link to, as signed-out visitors can't open it yet. */}
      <span>I agree to the Terms of service and the Privacy notice.</span>
    </label>
  )
}
