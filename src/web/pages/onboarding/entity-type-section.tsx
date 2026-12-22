import { BadgeCheck, Briefcase, Building2, Hash, Info, Landmark, PieChart, User, Users, Wallet, type LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { apiClient } from '@/web/api/client'
import { BusinessKind, endpoints, type Application, type EntityTypeAnswers } from '@/contract'
import { applicableAnswers, changedAnswers, entityTypeProblems, type EntityTypeField } from '@/domain/entity-type'
import { FieldError } from '@/web/components/field'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'
import { FundFields, LicenceFields } from './entity-type-fields'
import { ErrorSummary } from './error-summary'
import { fieldId } from './field-id'
import { SectionFrame } from './section-frame'
import { useSectionForm, type SectionRules } from './use-section-form'
import { WhyWeAsk } from './why-we-ask'
/** The radio cards, in the canvas's order and words. */
const BUSINESSES: { value: BusinessKind; description: string; icon: LucideIcon }[] = [
  { value: 'Private limited company', description: 'A company limited by shares and registered at Companies House.', icon: Building2 },
  { value: 'Public limited company', description: 'A plc whose shares can be offered to the public.', icon: Landmark },
  { value: 'LLP or partnership', description: 'Two or more partners running the business together.', icon: Users },
  { value: 'Sole trader', description: 'You run the business on your own, in your own name.', icon: User },
  { value: 'Fintech', description: 'You hold or move money for your own clients and need segregated accounts.', icon: Wallet },
  { value: 'Fund or holding company', description: 'You hold investments or own other companies.', icon: PieChart },
]

/** How Entity type's answers are kept, checked and saved. */
const ENTITY_TYPE_RULES: SectionRules<EntityTypeAnswers, EntityTypeField> = {
  section: 'Entity type',
  savedOf: (application) => application.entityType,
  applicable: applicableAnswers,
  changed: changedAnswers,
  problems: entityTypeProblems,
  send: (id, answers) => apiClient.send(endpoints.saveEntityType, answers, { params: { id } }),
}

/** How the error summary names each question. */
const QUESTIONS: Record<EntityTypeField, { label: string; icon: LucideIcon }> = {
  business: { label: 'Kind of business', icon: Building2 },
  licenceType: { label: 'Licence type', icon: BadgeCheck },
  regulator: { label: 'Regulator', icon: Landmark },
  licenceNumber: { label: 'Licence or firm reference number', icon: Hash },
  holdsClientMoney: { label: 'Client money', icon: Wallet },
  fundAdministrator: { label: 'Fund administrator', icon: Briefcase },
  investorTypes: { label: 'Who invests in it', icon: Users },
}

/** Section 1: what kind of business it is, which decides what the later sections ask. */
export function EntityTypeSection({ application }: { application: Application }) {
  const form = useSectionForm(application, ENTITY_TYPE_RULES)
  const { answers, update, problemOf } = form
  const summary = form.problems.map(({ field, message }) => ({ fieldId: fieldId(field), message, ...QUESTIONS[field] }))

  return (
    <SectionFrame form={form} intro="Tell us what kind of business you are, so we ask only what applies to you." aside={
        <WhyWeAsk>
          <p>The type decides who counts as a person with significant control and which documents we need.</p>
          <p>Not sure? Your certificate of incorporation says which type you are.</p>
        </WhyWeAsk>
      }>
      <ErrorSummary items={summary} ref={form.summaryRef} />
      <BusinessChoice
        entityName={application.entityName}
        value={answers.business}
        onChange={(business) => update({ business })}
        error={problemOf('business')}
      />
      {answers.business === 'Fintech' && <LicenceFields entityName={application.entityName} answers={answers} onChange={update} problemOf={problemOf} />}
      {answers.business === 'Fund or holding company' && (
        <FundFields entityName={application.entityName} answers={answers} onChange={update} problemOf={problemOf} />
      )}
      <p className="info-banner">
        <Info aria-hidden="true" className="size-4 shrink-0 text-info" />
        Changing this later resets the sections that depend on it, such as People and Documents.
      </p>
    </SectionFrame>
  )
}

type BusinessChoiceProps = {
  entityName: string
  value: BusinessKind | undefined
  onChange: (business: BusinessKind) => void
  error: string | undefined
}

function BusinessChoice({ entityName, value, onChange, error }: BusinessChoiceProps) {
  const labelId = useId()
  const errorId = useId()

  return (
    <div id={fieldId('business')} className="flex flex-col gap-2.5">
      <p id={labelId} className="text-table font-medium">
        What kind of business is {entityName}?
      </p>
      {error && (
        <FieldError id={errorId} className="-mt-1">
          {error}
        </FieldError>
      )}
      <RadioCards
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        value={value ?? null}
        onValueChange={(business) => onChange(BusinessKind.parse(business))}
      >
        {BUSINESSES.map((business) => (
          <RadioCard key={business.value} value={business.value} title={business.value} description={business.description} icon={business.icon} />
        ))}
      </RadioCards>
    </div>
  )
}
