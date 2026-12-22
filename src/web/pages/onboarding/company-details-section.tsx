import { Building2, CalendarDays, Flag as FlagIcon, Globe, Hash, MapPin, Phone, Search, Store, Tag, type LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { apiClient } from '@/web/api/client'
import {
  applicableCompanyDetails,
  changedCompanyDetails,
  companyDetailsProblems,
  answersForCountry,
  registeredDetails,
  type CompanyField,
} from '@/domain/company-details'
import { endpoints, type Application, type CompanyDetailsAnswers } from '@/contract'
import { COUNTRIES } from '@/domain/countries'
import { Checkbox } from '@/web/components/checkbox'
import { PhoneField } from '@/web/components/phone-field'
import { RegisteredDetails } from './company-details-fields'
import { CompanySearch } from './company-search'
import { ErrorSummary } from './error-summary'
import { fieldId } from './field-id'
import { CountryField, TextAnswer } from './section-fields'
import { SectionFrame } from './section-frame'
import { useSectionForm, type SectionRules } from './use-section-form'
import { WhyWeAsk } from './why-we-ask'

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

const UK_DIALLING_CODE = COUNTRIES['United Kingdom'].diallingCode

/** Nothing picked or entered yet: what "Search Companies House instead" goes back to. */
const NO_REGISTERED_DETAILS: CompanyDetailsAnswers = {
  source: undefined,
  legalName: undefined,
  companyNumber: undefined,
  incorporatedOn: undefined,
  sicCode: undefined,
  registeredAddress: undefined,
}

/** Section 2: the company as Companies House holds it, then how it trades. */
export function CompanyDetailsSection({ application }: { application: Application }) {
  const form = useSectionForm(application, COMPANY_DETAILS_RULES)
  const { answers, update, problemOf } = form
  const summary = form.problems.map(({ field, message }) => ({ fieldId: fieldId(field), message, ...QUESTIONS[field] }))
  const searchable = answers.country === 'United Kingdom' && answers.source !== 'Entered'

  return (
    <SectionFrame
      form={form}
      intro="Search Companies House and we’ll fill in what it holds. Check the rest and add how you trade."
      aside={
        <WhyWeAsk>
          <p>We match your details against the official register. Anything that came from Companies House can’t be edited here.</p>
          <p>Your trading address is where the business actually operates, if that’s different.</p>
        </WhyWeAsk>
      }
    >
      <ErrorSummary items={summary} ref={form.summaryRef} />
      <div className="form-grid">
        <CountryField
          field="country"
          label="Country of incorporation"
          value={answers.country}
          onChange={(country) => update(answersForCountry(country))}
          error={problemOf('country')}
        />
        {searchable && <CompanySearch error={problemOf('source')} onPick={(company) => update(registeredDetails(company))} onEnterYourself={() => update({ ...NO_REGISTERED_DETAILS, source: 'Entered' })} />}
      </div>
      <RegisteredDetails
        answers={answers}
        onChange={update}
        problemOf={problemOf}
        onSearchInstead={answers.country === 'United Kingdom' ? () => update(NO_REGISTERED_DETAILS) : undefined}
      />
      <div className="form-grid">
        <TextAnswer
          field="tradingName"
          label="Trading name"
          help="The name your customers know you by."
          value={answers.tradingName}
          onChange={(tradingName) => update({ tradingName })}
          autoComplete="organization"
        />
        <TradingAddressSame value={answers.tradingAddressSame ?? true} onChange={(tradingAddressSame) => update({ tradingAddressSame })} />
        {answers.tradingAddressSame === false && (
          <TextAnswer
            field="tradingAddress"
            label="Trading address"
            value={answers.tradingAddress}
            onChange={(tradingAddress) => update({ tradingAddress })}
            error={problemOf('tradingAddress')}
            autoComplete="street-address"
            className="col-span-2"
          />
        )}
        <TextAnswer
          field="website"
          label="Website"
          type="url"
          value={answers.website}
          onChange={(website) => update({ website })}
          error={problemOf('website')}
          autoComplete="url"
        />
        <PhoneField
          id={fieldId('phoneNumber')}
          label="Business phone"
          code={answers.phoneCode ?? UK_DIALLING_CODE}
          onCode={(phoneCode) => update({ phoneCode })}
          number={answers.phoneNumber ?? ''}
          onNumber={(phoneNumber) => update({ phoneNumber, phoneCode: answers.phoneCode ?? UK_DIALLING_CODE })}
          error={problemOf('phoneNumber')}
          autoComplete="tel"
        />
      </div>
    </SectionFrame>
  )
}

function TradingAddressSame({ value, onChange }: { value: boolean; onChange: (same: boolean) => void }) {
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
