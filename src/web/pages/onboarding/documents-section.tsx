import { FileText } from 'lucide-react'
import { useMemo } from 'react'
import { apiClient } from '@/web/api/client'
import { DocumentField, endpoints, type Application, type DocumentsAnswers, type EntityKind } from '@/contract'
import { applicableDocuments, changedDocuments, documentChecklist, documentProblems } from '@/domain/documents'
import { DocumentRow, NotNeededRow, type DocumentCopy } from './document-row'
import { ErrorSummary } from './error-summary'
import { fieldId } from './field-id'
import { SectionFrame } from './section-frame'
import { useSectionForm, type SectionRules } from './use-section-form'
import { WhyWeAsk } from './why-we-ask'

/** Each document's row, in the checklist's order (canvas OnbS6Docs). */
const DOCUMENTS: Record<DocumentField, DocumentCopy> = {
  incorporation: {
    title: 'Certificate of incorporation',
    hint: 'From Companies House, or the register where the business was formed.',
    uploadLabel: 'Upload certificate of incorporation',
  },
  proofOfAddress: {
    title: 'Proof of address, dated in the last 3 months',
    hint: 'A utility bill, council tax bill or bank statement for the business.',
    uploadLabel: 'Upload proof of address',
  },
  ownershipChart: {
    title: 'Ownership chart',
    hint: 'Shows everyone who owns 25% or more, directly or through other companies.',
    uploadLabel: 'Upload ownership chart',
  },
  bankStatement: {
    title: 'Business bank statement',
    hint: 'From your current bank, dated in the last 3 months.',
    uploadLabel: 'Upload business bank statement',
  },
  regulatoryLicence: {
    title: 'Regulatory licence',
    hint: 'Your licence or registration from your regulator.',
    uploadLabel: 'Upload regulatory licence',
  },
}

/** How Documents is kept, checked and saved: the checklist follows the entity type. */
function documentsRules(kind: EntityKind | undefined): SectionRules<DocumentsAnswers, DocumentField> {
  return {
    section: 'Documents',
    savedOf: (application) => application.documents,
    applicable: (answers) => applicableDocuments(answers, kind),
    changed: changedDocuments,
    problems: (answers) => documentProblems(answers, kind),
    send: (id, answers) => apiClient.send(endpoints.saveDocuments, answers, { params: { id } }),
  }
}

/** Why the licence isn't asked for: only fintechs need one, which this isn't, once its entity type says so. */
function notNeededReason({ kind, entityName }: Application) {
  if (!kind) return 'Only needed for fintechs.'

  return `Only needed for fintechs. Not needed for ${entityName}.`
}

/** Section 6: the checklist of documents for this entity type. */
export function DocumentsSection({ application }: { application: Application }) {
  const rules = useMemo(() => documentsRules(application.kind), [application.kind])
  const form = useSectionForm(application, rules)
  const { answers, update } = form
  const checklist = documentChecklist(application.kind)
  const summary = form.problems.map(({ field, message }) => ({
    fieldId: fieldId(field),
    message,
    label: DOCUMENTS[field].title,
    icon: FileText,
  }))

  return (
    <SectionFrame
      form={form}
      intro="Upload the documents below. We check each one is valid, readable and recent."
      aside={
        <WhyWeAsk title="What we accept">
          <p>Proof of address can be a utility bill, council tax bill or bank statement for the business, dated in the last 3 months.</p>
          <p>Documents in another language need a certified English translation.</p>
        </WhyWeAsk>
      }
    >
      <ErrorSummary items={summary} ref={form.summaryRef} />
      <ul aria-label="Documents to upload" className="card overflow-hidden shadow-none">
        {DocumentField.options.map((field) =>
          checklist.includes(field) ? (
            <DocumentRow
              key={field}
              copy={DOCUMENTS[field]}
              inputId={fieldId(field)}
              uploaded={answers[field]}
              onChange={(uploaded) => update({ ...answers, [field]: uploaded })}
            />
          ) : (
            <NotNeededRow key={field} title={DOCUMENTS[field].title} reason={notNeededReason(application)} />
          ),
        )}
      </ul>
      <p className="text-table text-ink-muted">PDF, JPG or PNG, up to 10 MB each. Scans and photos are fine if every corner is visible.</p>
    </SectionFrame>
  )
}
