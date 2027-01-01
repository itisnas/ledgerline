import { z } from 'zod'
import { IsoDateTime, Service, ServiceStatus } from './shared.ts'

/** Who a user is to Ledgerline: a client, or Ledgerline's own compliance staff. */
export const UserKind = z.enum(['client', 'compliance'])
export type UserKind = z.infer<typeof UserKind>

/** Ledgerline's compliance roles: a lead can do all an analyst can, and also assign work (spec: compliance console). */
export const StaffTitle = z.enum(['compliance_lead', 'compliance_analyst'])
export type StaffTitle = z.infer<typeof StaffTitle>
export const STAFF_TITLE = StaffTitle.enum

/** Who did something, or who holds it. Rules compare ids: two people can share a name. */
export const Person = z.object({
  id: z.string(),
  name: z.string().describe('On a record of what they did, as it was then.'),
})
export type Person = z.infer<typeof Person>

export const Me = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  kind: UserKind,
  title: StaffTitle.optional().describe(
    'Compliance staff only. Shown after the name in the avatar menu of the compliance console.',
  ),
})

export type Me = z.infer<typeof Me>

export const SignInRequest = z.object({ email: z.string(), password: z.string() })
export type SignInRequest = z.infer<typeof SignInRequest>

/** A six-digit code from a text or an email. */
export const CodeRequest = z.object({ code: z.string() })

/** The shortest password sign-up accepts: the form and the API share it, so they never disagree. */
export const PASSWORD_MIN_LENGTH = 8

export const SignUpRequest = z.object({
  name: z.string().trim().min(1, 'Enter your full name'),
  email: z.email('Enter an email address'),
  phone: z
    .string()
    .trim()
    .min(1, 'Enter your mobile number')
    .describe('With its country code, e.g. "+44 7700 900318".'),
  password: z.string().min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters`),
  acceptedTerms: z.literal(true, 'Accept the terms to continue'),
})

export type SignUpRequest = z.infer<typeof SignUpRequest>

export const ResetLinkRequest = z.object({ email: z.email('Enter an email address') })

/** Says nothing about whether the email has an account, so the page can't reveal who does. */
export const ResetLinkSent = z.object({})

export const EmailChallenge = z.object({
  codeSentTo: z.email().describe('The email address the sign-up code was sent to.'),
})
export type EmailChallenge = z.infer<typeof EmailChallenge>

export const MfaChallenge = z.object({
  codeSentTo: z.string().describe('Where the sign-in code was sent, masked, e.g. "•••• ••• 4821".'),
})

export type MfaChallenge = z.infer<typeof MfaChallenge>

export const Health = z.object({
  status: ServiceStatus,
  services: z.record(Service, ServiceStatus),
  checkedAt: IsoDateTime,
})

export type Health = z.infer<typeof Health>
