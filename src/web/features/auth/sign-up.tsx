import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useId } from 'react'
import { z } from 'zod'
import { signUp } from '@/web/api/auth'
import { ApiError } from '@/web/api/client'
import { PROBLEM_CODE, DEMO_EMAIL, PASSWORD_MIN_LENGTH, SignUpRequest } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { Input } from '@/web/components/input'
import { PhoneNumberGroup } from '@/web/components/phone-number-group'
import { DIALLING_CODES } from '@/domain/onboarding/countries'
import { passwordStrength, type PasswordStrength } from './password-strength'
import { cn } from '@/web/lib/utils'
import { AuthLayout } from './auth-layout'

/** The demo's first-time user (spec: seed data). */
const SAM = { name: 'Sam Patel', email: DEMO_EMAIL.sam, mobile: '7700 900318', password: 'northlight-2026' }

/** Taken emails say so; anything else (an outage) asks to try again. */
function errorMessage(error: Error) {
  if (error instanceof ApiError && error.problem?.code === PROBLEM_CODE.email_taken)
    return `${error.message} Sign in instead.`

  return 'We couldn’t create your account. Try again.'
}

function useSignUp() {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: signUp,
    onSuccess: () => navigate({ to: '/verify-email' }),
  })
}

/** Meter segments filled, and the rating's colour on the meter and its words. The rating is always written too. */
const METER: Record<PasswordStrength, { filled: number; tone: string; text: string }> = {
  Weak: { filled: 1, tone: 'bg-danger', text: 'text-danger' },
  Fair: { filled: 2, tone: 'bg-warning', text: 'text-warning' },
  Good: { filled: 3, tone: 'bg-success', text: 'text-success' },
  Strong: { filled: 4, tone: 'bg-success', text: 'text-success' },
}

function StrengthMeter({ strength }: { strength: PasswordStrength | null }) {
  const meter = strength ? METER[strength] : { filled: 0, tone: '' }

  return (
    <div aria-hidden="true" className="flex gap-1">
      {[0, 1, 2, 3].map((segment) => (
        <span
          key={segment}
          className={cn('h-1 flex-1 rounded-full bg-neutral-bg', segment < meter.filled && meter.tone)}
        />
      ))}
    </div>
  )
}

/** The password, with how strong it is. */
function PasswordField() {
  const { value, onChange, onBlur, error } = useBoundField<string>()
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
        aria-invalid={error ? true : undefined}
        aria-describedby={`${describedBy(id, 'help', error)} ${id}-strength`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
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
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

/** Accepting the terms. */
function TermsField() {
  const { value: checked, onChange, error } = useBoundField<boolean>()
  const id = useId()

  return (
    <Field>
      <label className="flex cursor-pointer items-start gap-2.5 text-table">
        <Checkbox
          required
          className="mt-0.5"
          checked={checked}
          onCheckedChange={onChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, undefined, error)}
        />
        {/* Plain text until Legal (slice 8.6) has pages to link to, as signed-out visitors can't open it yet. */}
        <span>I agree to the Terms of service and the Privacy notice.</span>
      </label>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

/** Sign-up's fields: the request's own rules, with the mobile number apart from its dialling code. */
const SignUpFields = z.object({
  name: SignUpRequest.shape.name,
  email: SignUpRequest.shape.email,
  countryCode: z.string(),
  mobile: SignUpRequest.shape.phone,
  password: SignUpRequest.shape.password,
  acceptedTerms: SignUpRequest.shape.acceptedTerms,
})

export function SignUpPage() {
  const { mutateAsync, error } = useSignUp()
  const form = useAppForm({
    defaultValues: {
      name: SAM.name,
      email: SAM.email,
      countryCode: DIALLING_CODES[0].value,
      mobile: SAM.mobile,
      password: SAM.password,
      acceptedTerms: false,
    },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: SignUpFields },
    // A refused sign-up shows its error above the button, so the form only waits for it to finish.
    onSubmit: ({ value: { countryCode, mobile, ...rest } }) =>
      mutateAsync({ ...rest, phone: `${countryCode} ${mobile}`, acceptedTerms: true }).catch(() => undefined),
  })

  return (
    <AuthLayout>
      <div className="flex flex-col gap-1.5">
        <h1 className="font-serif text-page font-semibold">Create your account</h1>
        <p className="text-table text-ink-muted">Open business accounts for your company in a few steps.</p>
      </div>
      <form.AppForm>
        <form.Form className="flex flex-col gap-4">
          <form.AppField name="name">
            {(field) => <field.TextField label="Full name" autoComplete="name" required />}
          </form.AppField>
          <form.AppField name="email">
            {(field) => <field.TextField label="Work email" type="email" autoComplete="email" required />}
          </form.AppField>
          <PhoneNumberGroup
            form={form}
            fields={{ code: 'countryCode', number: 'mobile' }}
            id="mobile"
            label="Mobile number"
            help="We text a code here when you sign in."
            autoComplete="tel-national"
          />
          <form.AppField name="password">{() => <PasswordField />}</form.AppField>
          <form.AppField name="acceptedTerms">{() => <TermsField />}</form.AppField>
          <p role="alert" className="form-error">
            {error && errorMessage(error)}
          </p>
          <form.SubmitButton busy="Creating account…">Create account</form.SubmitButton>
        </form.Form>
      </form.AppForm>
      <p className="text-table text-ink-muted">
        Already have an account?{' '}
        <Link to="/sign-in" className="link">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
