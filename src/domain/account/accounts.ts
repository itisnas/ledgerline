import { z } from 'zod'
import { DEMO_PASSWORD, type SignUpRequest } from '@/contract'
import { firstName } from '../names'

/** Every demo account has the one password (spec: mocked authentication). */
export const isRightPassword = (password: string) => password === DEMO_PASSWORD

/** Any six digits pass (spec: mocked authentication). */
export const isVerificationCode = (code: string) => /^\d{6}$/.test(code)

/** What a code needs before it can be checked; the form and the API both say it (spec: mocked authentication). */
export const CODE_PROBLEM = 'Enter the 6-digit code.'

/** Emails match whatever their case or surrounding spaces. */
export const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** A sign-up's details as kept until the email code is entered. */
export const SignUpDetails = z.object({ name: z.string(), email: z.string(), phone: z.string() })
export type SignUpDetails = z.infer<typeof SignUpDetails>

export function signUpDetails({ name, email, phone }: SignUpRequest): SignUpDetails {
  return { name: name.trim(), email: email.trim(), phone: phone.trim() }
}

/** A new client's first application is named after them, since sign-up asks no business name. */
export const firstBusinessName = (name: string) => `${firstName(name)}’s business`
