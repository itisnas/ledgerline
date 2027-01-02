import { PAYMENT_EVENT, PAYMENT_KIND, RAIL, type PaymentDetails, type Rail, type SinglePayment } from '@/contract'
import { ukDay } from '@/domain/uk-day'
import { approvalsNeeded, approversLeft, type Approver } from './approvals'
import type { TrackedPayment } from './payments'

/** Where SEPA reaches, as ISO codes: the EU, the EEA and the others in the scheme. */
// Grouped by how each is in, so a missing one shows.
// prettier-ignore
const SEPA_COUNTRIES = new Set([
  'AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU',
  'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
  'IS', 'LI', 'NO',
  'AD', 'AL', 'CH', 'GB', 'MC', 'MD', 'ME', 'MK', 'RS', 'SM', 'VA',
])

/** How a payment travels (spec: rails): by the currency that arrives and where. */
export function railOf({ currency, country }: Pick<SinglePayment, 'currency' | 'country'>): Rail {
  if (currency === 'GBP' && country === 'GB') return RAIL.faster_payments
  if (currency === 'EUR' && SEPA_COUNTRIES.has(country)) return RAIL.sepa_credit_transfer

  return RAIL.swift
}

/** The UK day the money moves: the day it is scheduled for, else the day it was sent, else the day it was created. */
export function valueDateOf(payment: TrackedPayment) {
  if (payment.kind === PAYMENT_KIND.single && payment.scheduledFor) return payment.scheduledFor

  const sent = payment.history.find(({ type }) => type === PAYMENT_EVENT.sent)

  return ukDay(new Date(sent?.at ?? payment.createdAt))
}

/** A payment opened on its own, for the entity's team. */
export function paymentDetails(payment: TrackedPayment, team: Approver[]): PaymentDetails {
  const details = {
    valueDate: valueDateOf(payment),
    approvalsNeeded: approvalsNeeded(payment),
    approvers: approversLeft(payment, team),
  }

  if (payment.kind === PAYMENT_KIND.bulk) return { ...payment, ...details }

  return { ...payment, ...details, rail: railOf(payment) }
}
