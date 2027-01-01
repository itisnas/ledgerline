import { PERSON_ROLE, type ApplicationPerson, type IdCheckStatus, type UploadedDocument } from '@/contract'
import { formatDate } from '@/web/lib/format'
import { PERSON_ROLE_LABEL } from '@/web/lib/answer-labels'

/** An ID check as compliance words it: a verified check passed. */
export const ID_CHECK: Record<IdCheckStatus, string> = {
  'Not sent': 'Not sent',
  'Link sent': 'Link sent, not started',
  'In progress': 'In progress',
  Verified: 'Passed',
  Failed: 'Failed',
}

/** A person's titles, e.g. Director; owning a share is said with its percentage instead. */
export const titlesOf = (person: ApplicationPerson) =>
  person.roles.filter((role) => role !== PERSON_ROLE.owner).map((role) => PERSON_ROLE_LABEL[role])

/** "0.97" */
export const livenessScore = (liveness: number) => liveness.toFixed(2)

/** "dated 02/09/26", where the document's date is known: the date the reviewer judges it by. */
export const datedPart = (document: UploadedDocument) =>
  document.datedOn ? [`dated ${formatDate(document.datedOn)}`] : []
