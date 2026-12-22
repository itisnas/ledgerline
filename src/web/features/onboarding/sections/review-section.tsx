import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Declaration, endpoints, type Application, type DeclarationsAnswers } from '@/contract'
import { isSentBack, sectionsLeft } from '@/domain/applications'
import { applicableDeclarations, changedDeclarations, declarationsStatus } from '@/domain/declarations'
import { apiClient } from '@/web/api/client'
import { Checkbox } from '@/web/components/checkbox'
import { ReviewSummary } from './review-summary'
import { SectionFrame } from './section-frame'
import { COMPLETE_ALL_SECTIONS, resubmitReason } from '../overview-copy'
import { SubmitApplication } from '../submit-dialog'
import { useSectionForm, type SectionRules } from './use-section-form'

/** How the declarations are kept and saved. Nothing to fix: Submit waits until all three are confirmed. */
const DECLARATIONS_RULES: SectionRules<DeclarationsAnswers, Declaration> = {
  section: 'Declarations and review',
  savedOf: (application) => application.declarations,
  applicable: applicableDeclarations,
  changed: changedDeclarations,
  problems: () => [],
  send: (id, answers) => apiClient.send(endpoints.saveDeclarations, answers, { params: { id } }),
}

/** Each declaration in the client's words (canvas OnbS7Review). */
const DECLARATION_TEXT: Record<Declaration, (entityName: string) => ReactNode> = {
  accurate: () => 'The information in this application is true and complete, and I’ll tell Ledgerline if anything changes.',
  authorised: (entityName) => (
    <>
      I’m authorised to open an account for {entityName} and to accept Ledgerline’s{' '}
      <Link to="/legal" className="link">
        business terms
      </Link>{' '}
      on its behalf.
    </>
  ),
  notPoliticallyExposed: () =>
    'Nobody named in this application is a politically exposed person (PEP) or subject to sanctions, except as I’ve told Ledgerline.',
}

type DeclarationsProps = { entityName: string; answers: DeclarationsAnswers; onChange: (change: DeclarationsAnswers) => void }

function Declarations({ entityName, answers, onChange }: DeclarationsProps) {
  return (
    <fieldset className="card flex flex-col gap-3 p-4">
      <legend className="px-1 text-section font-semibold">Declarations</legend>
      {Declaration.options.map((declaration) => (
        <label key={declaration} className="flex cursor-pointer items-start gap-2.5 text-table">
          <Checkbox className="mt-0.5" checked={answers[declaration] ?? false} onCheckedChange={(on) => onChange({ [declaration]: on })} />
          <span>{DECLARATION_TEXT[declaration](entityName)}</span>
        </label>
      ))}
    </fieldset>
  )
}

/** Why Submit can't be pressed yet, if it can't. Section 7's own status follows the declarations on screen. */
function submitReason(application: Application, answers: DeclarationsAnswers) {
  const othersLeft = sectionsLeft(application).filter((name) => name !== 'Declarations and review')

  if (isSentBack(application)) return resubmitReason(application)
  if (othersLeft.length > 0) return COMPLETE_ALL_SECTIONS
  if (declarationsStatus(answers) !== 'Complete') return 'Confirm all three declarations to submit'

  return undefined
}

/** Section 7: every other section summed up, the three declarations, then Submit. */
export function ReviewSection({ application }: { application: Application }) {
  const form = useSectionForm(application, DECLARATIONS_RULES)

  return (
    <SectionFrame
      form={form}
      primary={
        <SubmitApplication
          application={application}
          sending={isSentBack(application) ? 'resubmit' : 'submit'}
          reason={submitReason(application, form.answers)}
          save={form.save.flush}
        />
      }
    >
      <ReviewSummary application={application} />
      <Declarations entityName={application.entityName} answers={form.answers} onChange={form.update} />
    </SectionFrame>
  )
}
