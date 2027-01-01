import { PERSON_ROLE, type ApplicationPerson, type IdCheckStatus, type UploadedDocument } from '@/contract'
import { formatDate } from '@/web/lib/format'
import { PERSON_ROLE_LABEL } from '@/web/lib/answer-labels'

/** An ID check as compliance words it: a verified check passed. */
export const ID_CHECK_RESULT: Record<IdCheckStatus, string> = {
  not_sent: 'Not sent',
  link_sent: 'Link sent, not started',
  in_progress: 'In progress',
  verified: 'Passed',
  failed: 'Failed',
}

/** A person's titles, e.g. Director; owning a share is said with its percentage instead. */
export const titlesOf = (person: ApplicationPerson) =>
  person.roles.filter((role) => role !== PERSON_ROLE.owner).map((role) => PERSON_ROLE_LABEL[role])

/** "0.97" */
export const livenessScore = (liveness: number) => liveness.toFixed(2)

/** "dated 02/09/26", where the document's date is known: the date the reviewer judges it by. */
export const datedPart = (document: UploadedDocument) =>
  document.datedOn ? [`dated ${formatDate(document.datedOn)}`] : []
