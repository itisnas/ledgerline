import type { CaseFile, Me } from '@/contract'
import { approvalGaps, secondNeedsALead, type ApprovalGaps } from '@/domain/compliance/approval'
import { checkOf } from '@/domain/compliance/review'
import { isSentBack } from '@/domain/onboarding/applications'
import { clientName } from '@/domain/onboarding/people'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { formatDate, formatList, plural } from '@/web/lib/format'
import { Approve } from './approve'
import { Reject } from './reject'
import { RequestInfo } from './request-info'

/** "3 sections and 1 hit", "1 hit": what's left, without what isn't. */
function leftToDo({ sections, hits }: ApprovalGaps) {
  const parts: string[] = []
  if (sections) parts.push(plural(sections, 'section'))
  if (hits) parts.push(plural(hits, 'hit'))

  return parts.join(' and ')
}

/** "Verify the changed field in Business profile": the fields the client changed that nobody has checked again. */
function changesToVerify({ changes, checks }: CaseFile) {
  const unchecked = changes.filter((change) => !checkOf(checks, change.section, change.field))
  if (!unchecked.length) return undefined

  const fields = unchecked.length === 1 ? 'the changed field' : `the ${unchecked.length} changed fields`
  const sections = formatList([...new Set(unchecked.map((change) => SECTION_LABEL[change.section]))])

  return `Verify ${fields} in ${sections}`
}

/** "Waiting on Mu Trading: 2 requests sent 03/03/26." */
function waitingOnClient(application: CaseFile['application']) {
  if (!application.infoRequestedAt) throw new Error(`${application.id} was sent back without a date`)

  const requests = plural(application.requests.length, 'request')

  return `Waiting on ${clientName(application)}: ${requests} sent ${formatDate(application.infoRequestedAt)}.`
}

/** What still stands between the case and approval (canvas CmpWorkspace, the decision bar). */
function decisionHint(file: CaseFile) {
  const { application, approvals } = file
  if (isSentBack(application)) return waitingOnClient(application)

  const [first] = approvals
  if (first) {
    const second = secondNeedsALead(approvals) ? 'a lead’s second approval' : 'a second approval'

    return `${first.by.name} approved. Waiting for ${second}.`
  }

  const gaps = approvalGaps(application, file.checks, file.screening)
  if (gaps.sanctionsMatch) return 'A true sanctions match blocks approval.'

  const changes = changesToVerify(file)
  if (changes) return `${changes} to decide.`

  const left = leftToDo(gaps)
  if (!left) return 'Every section verified and every hit resolved.'

  return `Approve needs every section verified and every hit resolved: ${left} left.`
}

/** The decision bar (canvas `.dbar`). */
export function DecisionBar({ file, me }: { file: CaseFile; me: Me }) {
  return (
    <div role="region" aria-label="Decision" className="decision-bar">
      <span className="flex-1 text-table text-ink-muted">{decisionHint(file)}</span>
      <RequestInfo file={file} me={me} />
      <Reject file={file} me={me} />
      <Approve file={file} me={me} />
    </div>
  )
}
