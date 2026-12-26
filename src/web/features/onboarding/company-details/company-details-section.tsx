import { Building2, CalendarDays, Flag as FlagIcon, Globe, Hash, MapPin, Phone, Search, Store, Tag } from 'lucide-react'
import { endpoints, type Application, type CompanyDetailsAnswers, type Country } from '@/contract'
import {
  applicableCompanyDetails,
  changedCompanyDetails,
  companyDetailsProblems,
  answersForCountry,
  registeredDetails,
  type CompanyField,
} from '@/domain/onboarding/company-details'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { apiClient } from '@/web/api/client'
import { fieldErrorOf } from '@/web/components/form-context'
import { PhoneField } from '@/web/components/phone-field'
import { ErrorSummary } from '../sections/error-summary'
import { fieldId } from '../sections/field-id'
import { CountryField, TextAnswerField } from '../sections/section-fields'
import { SectionFrame } from '../sections/section-frame'
import { summaryItems, type Question } from '../sections/summary-items'
import { useSectionForm, type SectionRules } from '../sections/use-section-form'
import { TradingAddressSame } from './trading-address-same'
import { CompanySearch } from './company-search'
import { NO_REGISTERED_DETAILS, RegisteredDetails } from './registered-details'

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
const QUESTIONS: Record<CompanyField, Question> = {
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

/** Section 2: the company as Companies House holds it, then how it trades. */
export function CompanyDetailsSection({ application }: { application: Application }) {
  const { form, section } = useSectionForm(application, COMPANY_DETAILS_RULES)
  const { answers } = section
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
      <ErrorSummary items={summaryItems(section.problems, QUESTIONS)} ref={section.summaryRef} />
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
