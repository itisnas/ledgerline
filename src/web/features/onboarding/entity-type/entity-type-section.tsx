import {
  BadgeCheck,
  Briefcase,
  Building2,
  Hash,
  Info,
  Landmark,
  PieChart,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useId } from 'react'
import { sendEntityType } from '../api'
import {
  SECTION,
  BUSINESS_KIND,
  BusinessKind,
  LicenceType,
  Regulator,
  type Application,
  type EntityTypeAnswers,
} from '@/contract'
import {
  applicableAnswers,
  changedAnswers,
  entityTypeProblems,
  type EntityTypeField,
} from '@/domain/onboarding/entity-type'
import { FieldError } from '@/web/components/field'
import { withForm } from '@/web/components/form'
import { useBoundField } from '@/web/components/form-context'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'
import { ErrorSummary } from '../sections/error-summary'
import { fieldId } from '../sections/field-id'
import { SectionFrame } from '../sections/section-frame'
import { summaryItems, type Question } from '../sections/summary-items'
import { ClientMoneyQuestion, FollowUpCard, InvestorChoice } from './entity-type-fields'
import { ChoiceField, TextAnswerField } from '../sections/section-fields'
import { useSectionForm, type SectionRules } from '../sections/use-section-form'
import { BUSINESS_KIND_LABEL, LICENCE_TYPE_LABEL, REGULATOR_LABEL } from '@/web/lib/answer-labels'

/** The radio cards, in the canvas's order and words. */
const BUSINESSES: { value: BusinessKind; description: string; icon: LucideIcon }[] = [
  {
    value: BUSINESS_KIND.private_limited_company,
    description: 'A company limited by shares and registered at Companies House.',
    icon: Building2,
  },
  {
    value: BUSINESS_KIND.public_limited_company,
    description: 'A plc whose shares can be offered to the public.',
    icon: Landmark,
  },
  {
    value: BUSINESS_KIND.llp_or_partnership,
    description: 'Two or more partners running the business together.',
    icon: Users,
  },
  { value: BUSINESS_KIND.sole_trader, description: 'You run the business on your own, in your own name.', icon: User },
  {
    value: BUSINESS_KIND.fintech,
    description: 'You hold or move money for your own clients and need segregated accounts.',
    icon: Wallet,
  },
  {
    value: BUSINESS_KIND.fund_or_holding_company,
    description: 'You hold investments or own other companies.',
    icon: PieChart,
  },
]

/** How Entity type's answers are kept, checked and saved. */
const ENTITY_TYPE_RULES: SectionRules<EntityTypeAnswers, EntityTypeField> = {
  section: SECTION.entity_type,
  savedOf: (application) => application.entityType,
  applicable: applicableAnswers,
  changed: changedAnswers,
  problems: entityTypeProblems,
  send: sendEntityType,
}

/** How the error summary names each question. */
const QUESTIONS: Record<EntityTypeField, Question> = {
  business: { label: 'Kind of business', icon: Building2 },
  licenceType: { label: 'Licence type', icon: BadgeCheck },
  regulator: { label: 'Regulator', icon: Landmark },
  licenceNumber: { label: 'Licence or firm reference number', icon: Hash },
  holdsClientMoney: { label: 'Client money', icon: Wallet },
  fundAdministrator: { label: 'Fund administrator', icon: Briefcase },
  investorTypes: { label: 'Who invests in it', icon: Users },
}

/** What kind of business it is. */
function BusinessChoice({ entityName }: { entityName: string }) {
  const { value, onChange, error } = useBoundField<BusinessKind | undefined>()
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
          <RadioCard
            key={business.value}
            value={business.value}
            title={BUSINESS_KIND_LABEL[business.value]}
            description={business.description}
            icon={business.icon}
          />
        ))}
      </RadioCards>
    </div>
  )
}

const NO_ANSWERS: EntityTypeAnswers = {}

/**
 * A fintech's regulatory details (canvas Entity type, Fintech): fields of the section's form (TanStack Form's
 * withForm).
 */
const LicenceFields = withForm({
  defaultValues: NO_ANSWERS,
  props: { entityName: '' },
  render: function LicenceFields({ form, entityName }) {
    return (
      <FollowUpCard
        title="Your licence"
        intro={`Because ${entityName} is a fintech, we also need its regulatory details.`}
      >
        <form.AppField name="licenceType">
          {() => <ChoiceField label="Licence type" options={LicenceType.options} labels={LICENCE_TYPE_LABEL} />}
        </form.AppField>
        <form.AppField name="regulator">
          {() => <ChoiceField label="Regulator" options={Regulator.options} labels={REGULATOR_LABEL} />}
        </form.AppField>
        <form.AppField name="licenceNumber">
          {() => (
            <TextAnswerField
              label="Licence or firm reference number"
              help="As shown on the regulator’s register."
              mono
            />
          )}
        </form.AppField>
        <form.AppField name="holdsClientMoney">{() => <ClientMoneyQuestion />}</form.AppField>
      </FollowUpCard>
    )
  },
})

/** A fund's administrator and investors. The canvas has no board for it; it follows the fintech card. */
const FundFields = withForm({
  defaultValues: NO_ANSWERS,
  props: { entityName: '' },
  render: function FundFields({ form, entityName }) {
    return (
      <FollowUpCard
        title="Your fund"
        intro={`Because ${entityName} is a fund or holding company, we also need to know who runs it and who invests in it.`}
      >
        <form.AppField name="fundAdministrator">
          {() => (
            <TextAnswerField
              label="Fund administrator"
              help="The firm that keeps the fund’s books and investor records."
            />
          )}
        </form.AppField>
        <form.AppField name="investorTypes">{() => <InvestorChoice />}</form.AppField>
      </FollowUpCard>
    )
  },
})

/** Section 1: what kind of business it is, which decides what the later sections ask. */
export function EntityTypeSection({ application }: { application: Application }) {
  const { form, section } = useSectionForm(application, ENTITY_TYPE_RULES)
  const { business } = section.answers

  return (
    <SectionFrame form={section}>
      <ErrorSummary items={summaryItems(section.problems, QUESTIONS)} ref={section.summaryRef} />
      <form.AppField name="business">{() => <BusinessChoice entityName={application.entityName} />}</form.AppField>
      {business === BUSINESS_KIND.fintech && <LicenceFields form={form} entityName={application.entityName} />}
      {business === BUSINESS_KIND.fund_or_holding_company && (
        <FundFields form={form} entityName={application.entityName} />
      )}
      <p className="info-banner">
        <Info aria-hidden="true" className="size-4 shrink-0 text-info" />
        Changing this later checks People and Documents again against the new type.
      </p>
    </SectionFrame>
  )
}
