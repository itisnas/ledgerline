import { ArrowLeftRight, Banknote, Coins, Factory, Globe, Hash, NotebookPen, Target } from 'lucide-react'
import { formatList } from '@/web/lib/format'
import { sendBusinessProfile } from '../api'
import {
  applicableBusinessProfile,
  businessProfileProblems,
  changedBusinessProfile,
  type BusinessProfileField,
} from '@/domain/onboarding/business-profile'
import {
  SECTION,
  COUNTRY,
  Country,
  Currency,
  FundsSource,
  Industry,
  MonthlyVolume,
  PaymentsPerMonth,
  type Application,
  type BusinessProfileAnswers,
} from '@/contract'
import type { PickOption } from '@/web/components/multi-pick'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { currencyFlag } from '@/web/lib/money'
import { ChipsQuestion, DescriptionAnswer, PickQuestion, PurposeCards } from './business-profile-fields'
import { ErrorSummary } from '../sections/error-summary'
import { ChoiceField } from '../sections/section-fields'
import { SectionFrame } from '../sections/section-frame'
import { summaryItems, type Question } from '../sections/summary-items'
import { useSectionForm, type SectionRules } from '../sections/use-section-form'
import {
  FUNDS_SOURCE_LABEL,
  INDUSTRY_LABEL,
  MONTHLY_VOLUME_LABEL,
  PAYMENTS_PER_MONTH_LABEL,
} from '@/web/lib/answer-labels'

/** How Business profile's answers are kept, checked and saved. */
const BUSINESS_PROFILE_RULES: SectionRules<BusinessProfileAnswers, BusinessProfileField> = {
  section: SECTION.business_profile,
  savedOf: (application) => application.businessProfile,
  applicable: applicableBusinessProfile,
  changed: changedBusinessProfile,
  problems: businessProfileProblems,
  send: sendBusinessProfile,
}

/** How the error summary names each question. */
const QUESTIONS: Record<BusinessProfileField, Question> = {
  description: { label: 'What the business does', icon: NotebookPen },
  industry: { label: 'Industry', icon: Factory },
  fundsSource: { label: 'Main source of funds', icon: Banknote },
  countries: { label: 'Countries you’ll pay or get paid from', icon: Globe },
  currencies: { label: 'Currencies you’ll use', icon: Coins },
  monthlyVolume: { label: 'Expected monthly volume, in GBP', icon: ArrowLeftRight },
  paymentsPerMonth: { label: 'Payments per month', icon: Hash },
  purposes: { label: 'What you’ll use Ledgerline for', icon: Target },
}

const COUNTRY_OPTIONS: PickOption<Country>[] = Country.options.map((country) => ({
  value: country,
  label: COUNTRIES[country].name,
  flag: COUNTRIES[country].flag,
}))
const CURRENCY_OPTIONS: PickOption<Currency>[] = Currency.options.map((currency) => ({
  value: currency,
  label: currency,
  flag: currencyFlag(currency),
}))

/** Countries whose payments need a purpose code, and how a sentence names them (canvas: "China and the UAE"). */
const PURPOSE_CODE_COUNTRIES: { country: Country; inSentence: string }[] = [
  { country: COUNTRY.CN, inSentence: 'China' },
  { country: COUNTRY.AE, inSentence: 'the UAE' },
]

/** The note under currencies when a chosen country needs a purpose code on each payment. */
function purposeCodeHelp(countries: readonly Country[] = []) {
  const named = PURPOSE_CODE_COUNTRIES.filter(({ country }) => countries.includes(country)).map(
    ({ inSentence }) => inSentence,
  )
  if (named.length === 0) return undefined

  const list = formatList(named)

  return `Payments to ${list} need a purpose code. We’ll ask for it when you pay.`
}

/** Section 3: what the business does and how it expects to use its account. */
export function BusinessProfileSection({ application }: { application: Application }) {
  const { form, section } = useSectionForm(application, BUSINESS_PROFILE_RULES)

  return (
    <SectionFrame form={section}>
      <ErrorSummary items={summaryItems(section.problems, QUESTIONS)} ref={section.summaryRef} />
      <form.AppField name="description">
        {() => <DescriptionAnswer label={`What does ${application.entityName} do?`} />}
      </form.AppField>
      <div className="form-grid">
        <form.AppField name="industry">
          {() => <ChoiceField label="Industry" options={Industry.options} labels={INDUSTRY_LABEL} />}
        </form.AppField>
        <form.AppField name="fundsSource">
          {() => <ChoiceField label="Main source of funds" options={FundsSource.options} labels={FUNDS_SOURCE_LABEL} />}
        </form.AppField>
      </div>
      <form.AppField name="countries">
        {() => (
          <PickQuestion
            label="Countries you’ll pay or get paid from"
            options={COUNTRY_OPTIONS}
            addLabel="Add country"
          />
        )}
      </form.AppField>
      <form.AppField name="currencies">
        {() => (
          <PickQuestion
            label="Currencies you’ll use"
            help={purposeCodeHelp(section.answers.countries)}
            options={CURRENCY_OPTIONS}
            addLabel="Add currency"
          />
        )}
      </form.AppField>
      <form.AppField name="monthlyVolume">
        {() => (
          <ChipsQuestion
            label="Expected monthly volume, in GBP"
            options={MonthlyVolume.options}
            labels={MONTHLY_VOLUME_LABEL}
          />
        )}
      </form.AppField>
      <form.AppField name="paymentsPerMonth">
        {() => (
          <ChipsQuestion
            label="Payments per month"
            options={PaymentsPerMonth.options}
            labels={PAYMENTS_PER_MONTH_LABEL}
          />
        )}
      </form.AppField>
      <form.AppField name="purposes">{() => <PurposeCards />}</form.AppField>
    </SectionFrame>
  )
}
