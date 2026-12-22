import { ArrowLeftRight, Banknote, Coins, Factory, Globe, Hash, NotebookPen, Target, type LucideIcon } from 'lucide-react'
import { apiClient } from '@/web/api/client'
import { applicableBusinessProfile, businessProfileProblems, changedBusinessProfile, type BusinessProfileField } from '@/domain/business-profile'
import {
  Country,
  Currency,
  endpoints,
  FundsSource,
  Industry,
  MonthlyVolume,
  PaymentsPerMonth,
  type Application,
  type BusinessProfileAnswers,
} from '@/contract'
import type { PickOption } from '@/web/components/multi-pick'
import { COUNTRIES } from '@/domain/countries'
import { currencyFlag } from '@/web/lib/money'
import { ChipsQuestion, DescriptionAnswer, PickQuestion, PurposeCards } from './business-profile-fields'
import { ErrorSummary } from './error-summary'
import { fieldId } from './field-id'
import { ChoiceField } from './section-fields'
import { SectionFrame } from './section-frame'
import { useSectionForm, type SectionRules } from './use-section-form'
import { WhyWeAsk } from './why-we-ask'

/** How Business profile's answers are kept, checked and saved. */
const BUSINESS_PROFILE_RULES: SectionRules<BusinessProfileAnswers, BusinessProfileField> = {
  section: 'Business profile',
  savedOf: (application) => application.businessProfile,
  applicable: applicableBusinessProfile,
  changed: changedBusinessProfile,
  problems: businessProfileProblems,
  send: (id, answers) => apiClient.send(endpoints.saveBusinessProfile, answers, { params: { id } }),
}

/** How the error summary names each question. */
const QUESTIONS: Record<BusinessProfileField, { label: string; icon: LucideIcon }> = {
  description: { label: 'What the business does', icon: NotebookPen },
  industry: { label: 'Industry', icon: Factory },
  fundsSource: { label: 'Main source of funds', icon: Banknote },
  countries: { label: 'Countries you’ll pay or get paid from', icon: Globe },
  currencies: { label: 'Currencies you’ll use', icon: Coins },
  monthlyVolume: { label: 'Expected monthly volume, in GBP', icon: ArrowLeftRight },
  paymentsPerMonth: { label: 'Payments per month', icon: Hash },
  purposes: { label: 'What you’ll use Ledgerline for', icon: Target },
}

const COUNTRY_OPTIONS: PickOption<Country>[] = Country.options.map((country) => ({ value: country, label: country, flag: COUNTRIES[country].flag }))
const CURRENCY_OPTIONS: PickOption<Currency>[] = Currency.options.map((currency) => ({ value: currency, label: currency, flag: currencyFlag(currency) }))

/** Countries whose payments need a purpose code, and how a sentence names them (canvas: "China and the UAE"). */
const PURPOSE_CODE_COUNTRIES: { country: Country; inSentence: string }[] = [
  { country: 'China', inSentence: 'China' },
  { country: 'United Arab Emirates', inSentence: 'the UAE' },
]

/** The note under currencies when a chosen country needs a purpose code on each payment. */
function purposeCodeHelp(countries: readonly Country[] = []) {
  const named = PURPOSE_CODE_COUNTRIES.filter(({ country }) => countries.includes(country)).map(({ inSentence }) => inSentence)
  if (named.length === 0) return undefined

  const list = new Intl.ListFormat('en-GB', { type: 'conjunction' }).format(named)

  return `Payments to ${list} need a purpose code. We’ll ask for it when you pay.`
}

/** Section 3: what the business does and how it expects to use its account. */
export function BusinessProfileSection({ application }: { application: Application }) {
  const form = useSectionForm(application, BUSINESS_PROFILE_RULES)
  const { answers, update, problemOf } = form
  const summary = form.problems.map(({ field, message }) => ({ fieldId: fieldId(field), message, ...QUESTIONS[field] }))

  return (
    <SectionFrame
      form={form}
      intro="Tell us what you do and how you expect to use your account. Estimates are fine."
      aside={
        <WhyWeAsk>
          <p>Regulators require us to understand how you’ll use your account, so we can spot anything unusual.</p>
          <p>You can change these later. Volumes well above your estimate may prompt a check-in.</p>
        </WhyWeAsk>
      }
    >
      <ErrorSummary items={summary} ref={form.summaryRef} />
      <DescriptionAnswer
        label={`What does ${application.entityName} do?`}
        value={answers.description}
        onChange={(description) => update({ description })}
        error={problemOf('description')}
      />
      <div className="form-grid">
        <ChoiceField
          field="industry"
          label="Industry"
          options={Industry.options}
          value={answers.industry}
          onChange={(industry) => update({ industry: Industry.parse(industry) })}
          error={problemOf('industry')}
        />
        <ChoiceField
          field="fundsSource"
          label="Main source of funds"
          options={FundsSource.options}
          value={answers.fundsSource}
          onChange={(fundsSource) => update({ fundsSource: FundsSource.parse(fundsSource) })}
          error={problemOf('fundsSource')}
        />
      </div>
      <PickQuestion
        field="countries"
        label="Countries you’ll pay or get paid from"
        options={COUNTRY_OPTIONS}
        value={answers.countries}
        onChange={(countries) => update({ countries })}
        addLabel="Add country"
        error={problemOf('countries')}
      />
      <PickQuestion
        field="currencies"
        label="Currencies you’ll use"
        help={purposeCodeHelp(answers.countries)}
        options={CURRENCY_OPTIONS}
        value={answers.currencies}
        onChange={(currencies) => update({ currencies })}
        addLabel="Add currency"
        error={problemOf('currencies')}
      />
      <ChipsQuestion
        field="monthlyVolume"
        label="Expected monthly volume, in GBP"
        options={MonthlyVolume.options}
        value={answers.monthlyVolume}
        onChange={(monthlyVolume) => update({ monthlyVolume })}
        error={problemOf('monthlyVolume')}
      />
      <ChipsQuestion
        field="paymentsPerMonth"
        label="Payments per month"
        options={PaymentsPerMonth.options}
        value={answers.paymentsPerMonth}
        onChange={(paymentsPerMonth) => update({ paymentsPerMonth })}
        error={problemOf('paymentsPerMonth')}
      />
      <PurposeCards value={answers.purposes} onChange={(purposes) => update({ purposes })} error={problemOf('purposes')} />
    </SectionFrame>
  )
}
