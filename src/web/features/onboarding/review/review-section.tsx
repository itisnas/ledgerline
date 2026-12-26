import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { Declaration, endpoints, type Application, type DeclarationsAnswers } from '@/contract'
import { isSentBack, sectionsLeft } from '@/domain/onboarding/applications'
import { applicableDeclarations, changedDeclarations, declarationsStatus } from '@/domain/onboarding/declarations'
import { apiClient } from '@/web/api/client'
import { Checkbox } from '@/web/components/checkbox'
import { withForm } from '@/web/components/form'
import { ReviewSummary } from './review-summary'
import { SectionFrame } from '../sections/section-frame'
import { COMPLETE_ALL_SECTIONS, resubmitReason } from '../overview-copy'
import { SubmitApplication } from '../submit-dialog'
import { useSectionForm, type SectionRules } from '../sections/use-section-form'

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
  accurate: () =>
    'The information in this application is true and complete, and I’ll tell Ledgerline if anything changes.',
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

const NONE_CONFIRMED: DeclarationsAnswers = {}

/** The three declarations, each a field of the section's form (TanStack Form's withForm). */
const Declarations = withForm({
  defaultValues: NONE_CONFIRMED,
  props: { entityName: '' },
  render: function Declarations({ form, entityName }) {
    return (
      <fieldset className="card flex flex-col gap-3 p-4">
        <legend className="px-1 text-section font-semibold">Declarations</legend>
        {Declaration.options.map((declaration) => (
          <form.AppField key={declaration} name={declaration}>
            {(field) => (
              <label className="flex cursor-pointer items-start gap-2.5 text-table has-data-disabled:cursor-not-allowed">
                <Checkbox
                  className="mt-0.5"
                  checked={field.state.value ?? false}
                  onCheckedChange={field.handleChange}
                />
                <span>{DECLARATION_TEXT[declaration](entityName)}</span>
              </label>
            )}
          </form.AppField>
        ))}
      </fieldset>
    )
  },
})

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
  const { form, section } = useSectionForm(application, DECLARATIONS_RULES)

  return (
    <SectionFrame
      form={section}
      primary={
        <SubmitApplication
          application={application}
          sending={isSentBack(application) ? 'resubmit' : 'submit'}
          reason={submitReason(application, section.answers)}
          save={section.save.flush}
        />
      }
    >
      <ReviewSummary application={application} />
      <Declarations form={form} entityName={application.entityName} />
    </SectionFrame>
  )
}
