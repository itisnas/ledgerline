import { useStore } from '@tanstack/react-form'
import {
  Building2,
  CalendarDays,
  Flag as FlagIcon,
  Globe,
  Hash,
  MapPin,
  Phone,
  Search,
  Store,
  Tag,
  type LucideIcon,
} from 'lucide-react'
import { useId } from 'react'
import { apiClient } from '@/web/api/client'
import {
  applicableCompanyDetails,
  changedCompanyDetails,
  companyDetailsProblems,
  answersForCountry,
  registeredDetails,
  type CompanyField,
} from '@/domain/onboarding/company-details'
import { endpoints, type Application, type CompanyDetailsAnswers, type Country } from '@/contract'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { Checkbox } from '@/web/components/checkbox'
import { withForm } from '@/web/components/form'
import { fieldErrorOf, useBoundField } from '@/web/components/form-context'
import { PhoneField } from '@/web/components/phone-field'
import { FromRegister } from './company-details-fields'
import { CompanySearch } from './company-search'
import { ErrorSummary } from './error-summary'
import { fieldId } from './field-id'
import { CountryField, TextAnswerField } from './section-fields'
import { SectionFrame } from './section-frame'
import { useSectionForm, type SectionRules } from './use-section-form'

const UK_DIALLING_CODE = COUNTRIES['United Kingdom'].diallingCode

/** How Company details' answers are kept, checked and saved. */
const COMPANY_DETAILS_RULES: SectionRules<CompanyDetailsAnswers, CompanyField> = {
  section: 'Company details',
  savedOf: (application) => application.companyDetails,
  applicable: applicableCompanyDetails,
  changed: changedCompanyDetails,
  problems: companyDetailsProblems,
  send: (id, answers) => apiClient.send(endpoints.saveCompanyDetails, answers, { params: { id } }),
}

/** How the error summary names each question. */
const QUESTIONS: Record<CompanyField, { label: string; icon: LucideIcon }> = {
  country: { label: 'Country of incorporation', icon: FlagIcon },
  source: { label: 'Find your company', icon: Search },
  legalName: { label: 'Legal name', icon: Building2 },
  companyNumber: { label: 'Company number', icon: Hash },
  incorporatedOn: { label: 'Incorporation date', icon: CalendarDays },
  sicCode: { label: 'SIC code', icon: Tag },
  registeredAddress: { label: 'Registered address', icon: MapPin },
  tradingName: { label: 'Trading name', icon: Store },
  tradingAddressSame: { label: 'Trading address', icon: MapPin },
  tradingAddress: { label: 'Trading address', icon: MapPin },
  website: { label: 'Website', icon: Globe },
  phoneCode: { label: 'Business phone', icon: Phone },
  phoneNumber: { label: 'Business phone', icon: Phone },
}

/** Nothing picked or entered yet: what "Search Companies House instead" goes back to. */
const NO_REGISTERED_DETAILS: CompanyDetailsAnswers = {
  source: undefined,
  legalName: undefined,
  companyNumber: undefined,
  incorporatedOn: undefined,
  sicCode: undefined,
  registeredAddress: undefined,
}

/** Whether it trades from its registered address: yes until said otherwise. */
function TradingAddressSame() {
  const { value = true, onChange } = useBoundField<boolean | undefined>()
  const labelId = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-table font-medium">
        Trading address
      </span>
      <label className="flex h-8 items-center gap-2 text-table">
        <Checkbox checked={value} onCheckedChange={onChange} aria-describedby={labelId} />
        Same as registered address
      </label>
    </div>
  )
}

const NO_ANSWERS: CompanyDetailsAnswers = {}

/** The registered details, typed in: each a field of the section's form (TanStack Form's withForm). */
const EnteredByHand = withForm({
  defaultValues: NO_ANSWERS,
  render: function EnteredByHand({ form }) {
    return (
      <div className="form-grid">
        <form.AppField name="legalName">{() => <TextAnswerField label="Legal name" />}</form.AppField>
        <form.AppField name="companyNumber">{() => <TextAnswerField label="Company number" mono />}</form.AppField>
        <form.AppField name="incorporatedOn">
          {() => <TextAnswerField label="Incorporation date" type="date" />}
        </form.AppField>
        <form.AppField name="sicCode">{() => <TextAnswerField label="SIC code" help="Optional." />}</form.AppField>
        <form.AppField name="registeredAddress">
          {() => <TextAnswerField label="Registered address" className="col-span-2" />}
        </form.AppField>
      </div>
    )
  },
})

/**
 * The company as registered. Picked from Companies House, it is the register's and can't be changed
 * here (canvas); entered by hand, each field is the client's to fill in.
 */
const RegisteredDetails = withForm({
  defaultValues: NO_ANSWERS,
  // Searching again is offered only where there is a register: the United Kingdom.
  props: { canSearchInstead: false, onSearchInstead: () => {} },
  render: function RegisteredDetails({ form, canSearchInstead, onSearchInstead }) {
    const answers = useStore(form.store, (state) => state.values)
    if (!answers.source) return null

    const fromRegister = answers.source === 'Companies House'

    return (
      <section aria-labelledby="registered-details" className="card flex flex-col gap-3.5 p-4 shadow-none">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <h2 id="registered-details" className="text-card-title font-semibold">
            Registered details
          </h2>
          {fromRegister && <span className="chip-primary">From Companies House</span>}
          <span className="flex-1" />
          {fromRegister ? (
            <span className="text-caption text-ink-muted">Wrong? Update Companies House first.</span>
          ) : (
            canSearchInstead && (
              <button type="button" className="link text-caption" onClick={onSearchInstead}>
                Search Companies House instead
              </button>
            )
          )}
        </div>
        {fromRegister ? <FromRegister answers={answers} /> : <EnteredByHand form={form} />}
      </section>
    )
  },
})

/** Section 2: the company as Companies House holds it, then how it trades. */
export function CompanyDetailsSection({ application }: { application: Application }) {
  const { form, section } = useSectionForm(application, COMPANY_DETAILS_RULES)
  const { answers } = section
  const summary = section.problems.map(({ field, message }) => ({
    fieldId: fieldId(field),
    message,
    ...QUESTIONS[field],
  }))
  const searchable = answers.country === 'United Kingdom' && answers.source !== 'Entered'

  /** The registered details arrive together: picked from the register, typed in, or cleared to search again. */
  function fillRegistered(details: CompanyDetailsAnswers) {
    form.setFieldValue('source', details.source)
    form.setFieldValue('legalName', details.legalName)
    form.setFieldValue('companyNumber', details.companyNumber)
    form.setFieldValue('incorporatedOn', details.incorporatedOn)
    form.setFieldValue('sicCode', details.sicCode)
    form.setFieldValue('registeredAddress', details.registeredAddress)
  }

  /** The dialling code shown is the UK's until another is picked; it is kept once there is a number to go with it. */
  function typePhoneNumber(phoneNumber: string) {
    form.setFieldValue('phoneNumber', phoneNumber)
    form.setFieldValue('phoneCode', answers.phoneCode ?? UK_DIALLING_CODE)
  }

  /** Outside the United Kingdom there is no register to search, so the details are entered by hand. */
  function followCountry(country: Country | undefined) {
    const source = country && answersForCountry(country).source
    if (source) form.setFieldValue('source', source)
  }

  return (
    <SectionFrame form={section}>
      <ErrorSummary items={summary} ref={section.summaryRef} />
      <div className="form-grid">
        <form.AppField name="country" listeners={{ onChange: ({ value }) => followCountry(value) }}>
          {() => <CountryField label="Country of incorporation" />}
        </form.AppField>
        {searchable && (
          <form.AppField name="source">
            {(field) => (
              <CompanySearch
                error={fieldErrorOf(field.state.meta.errors)}
                onPick={(company) => fillRegistered(registeredDetails(company))}
                onEnterYourself={() => fillRegistered({ ...NO_REGISTERED_DETAILS, source: 'Entered' })}
              />
            )}
          </form.AppField>
        )}
      </div>
      <RegisteredDetails
        form={form}
        canSearchInstead={answers.country === 'United Kingdom'}
        onSearchInstead={() => fillRegistered(NO_REGISTERED_DETAILS)}
      />
      <div className="form-grid">
        <form.AppField name="tradingName">
          {() => (
            <TextAnswerField
              label="Trading name"
              help="The name your customers know you by."
              autoComplete="organization"
            />
          )}
        </form.AppField>
        <form.AppField name="tradingAddressSame">{() => <TradingAddressSame />}</form.AppField>
        {answers.tradingAddressSame === false && (
          <form.AppField name="tradingAddress">
            {() => <TextAnswerField label="Trading address" autoComplete="street-address" className="col-span-2" />}
          </form.AppField>
        )}
        <form.AppField name="website">
          {() => <TextAnswerField label="Website" type="url" autoComplete="url" />}
        </form.AppField>
        <form.AppField name="phoneNumber">
          {(field) => (
            <PhoneField
              id={fieldId('phoneNumber')}
              label="Business phone"
              code={answers.phoneCode ?? UK_DIALLING_CODE}
              onCode={(phoneCode) => form.setFieldValue('phoneCode', phoneCode)}
              number={field.state.value ?? ''}
              onNumber={typePhoneNumber}
              error={fieldErrorOf(field.state.meta.errors)}
              autoComplete="tel"
            />
          )}
        </form.AppField>
      </div>
    </SectionFrame>
  )
}
