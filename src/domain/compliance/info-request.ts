import type { Application, FieldCheck, InfoRequest } from '@/contract'
import { withSectionStatus } from '../onboarding/applications'
import { checksRefusal } from './review'

/** Every flagged field, as what the client is asked to do and where (spec: one "more information" request). */
export function flaggedRequests(checks: FieldCheck[]): InfoRequest[] {
  return checks.flatMap(({ section, verdict, message }) => {
    if (verdict !== 'Flagged') return []
    if (!message) throw new Error(`A flag in ${section} reached the request without a message`)

    return [{ section, message }]
  })
}

export type InfoRequestRefusal = 'not yours' | 'decided' | 'sent back' | 'nothing flagged'

/** Only the case's reviewer sends a request, once per round, and only with something flagged in it. */
export function infoRequestRefusal(
  application: Application,
  reviewer: string,
  checks: FieldCheck[],
): InfoRequestRefusal | undefined {
  const refusal = checksRefusal(application, reviewer)
  if (refusal) return refusal
  if (application.status === 'More information needed') return 'sent back'

  return flaggedRequests(checks).length ? undefined : 'nothing flagged'
}

/**
 * Sent back to the client at `at`: it waits on them, with each requested section marked Action required until they
 * save it again.
 */
export function sentBack<A extends Application>(application: A, requests: InfoRequest[], note: string, at: string): A {
  const marked = requests.reduce(
    (changed, request) => withSectionStatus(changed, request.section, 'Action required'),
    application,
  )

  return { ...marked, status: 'More information needed', requests, infoRequestedAt: at, infoNote: note || undefined }
}
