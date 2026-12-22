import { Country, type CompanyDetailsAnswers } from '@/api/contract'
import type { CompanyField } from '@/api/company-details'
import { describedBy } from '@/components/described-by'
import { Field, FieldError, FieldLabel } from '@/components/field'
import { Flag } from '@/components/phone-field'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/select'
import { COUNTRIES } from '@/lib/countries'
import { formatFullDate } from '@/lib/format'
import { fieldId } from './field-id'
import { TextAnswer } from './section-fields'

type CountryChoiceProps = { value: Country | undefined; onChange: (country: Country) => void; error: string | undefined }

const COUNTRY_ITEMS = Country.options.map((country) => ({ value: country, label: country }))

export function CountryChoice({ value, onChange, error }: CountryChoiceProps) {
  const id = fieldId('country')
  return (
    <Field>
      <FieldLabel htmlFor={id}>Country of incorporation</FieldLabel>
      <Select items={COUNTRY_ITEMS} value={value ?? null} onValueChange={(country) => country && onChange(Country.parse(country))}>
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, undefined, error)}>
          <SelectValue>{(country: Country | null) => (country ? <CountryName country={country} /> : <span className="text-ink-muted">Choose one</span>)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Country.options.map((country) => (
            <SelectItem key={country} value={country}>
              <CountryName country={country} />
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

function CountryName({ country }: { country: Country }) {
  return (
    <span className="flex items-center gap-2">
      <Flag flag={COUNTRIES[country].flag} />
      {country}
    </span>
  )
}

type RegisteredDetailsProps = {
  answers: CompanyDetailsAnswers
  onChange: (change: CompanyDetailsAnswers) => void
  problemOf: (field: CompanyField) => string | undefined
  /** Back to the search, for a UK company entered by hand. */
  onSearchInstead: (() => void) | undefined
}

/**
 * The company as registered. Picked from Companies House, it is the register's and can't be changed
 * here (canvas); entered by hand, each field is the client's to fill in.
 */
export function RegisteredDetails({ answers, onChange, problemOf, onSearchInstead }: RegisteredDetailsProps) {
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
          onSearchInstead && (
            <button type="button" className="link text-caption" onClick={onSearchInstead}>
              Search Companies House instead
            </button>
          )
        )}
      </div>
      {fromRegister ? <FromRegister answers={answers} /> : <EnteredByHand answers={answers} onChange={onChange} problemOf={problemOf} />}
    </section>
  )
}

function FromRegister({ answers }: { answers: CompanyDetailsAnswers }) {
  const noChange = () => undefined
  return (
    <div className="form-grid">
      <TextAnswer field="legalName" label="Legal name" value={answers.legalName} onChange={noChange} readOnly />
      <TextAnswer field="companyNumber" label="Company number" value={answers.companyNumber} onChange={noChange} readOnly mono />
      <TextAnswer field="incorporatedOn" label="Incorporation date" value={answers.incorporatedOn && formatFullDate(answers.incorporatedOn)} onChange={noChange} readOnly />
      <TextAnswer field="sicCode" label="SIC code" value={answers.sicCode} onChange={noChange} readOnly />
      <TextAnswer field="registeredAddress" label="Registered address" value={answers.registeredAddress} onChange={noChange} readOnly className="col-span-2" />
    </div>
  )
}

type EnteredByHandProps = {
  answers: CompanyDetailsAnswers
  onChange: (change: CompanyDetailsAnswers) => void
  problemOf: (field: CompanyField) => string | undefined
}

function EnteredByHand({ answers, onChange, problemOf }: EnteredByHandProps) {
  return (
    <div className="form-grid">
      <TextAnswer field="legalName" label="Legal name" value={answers.legalName} onChange={(legalName) => onChange({ legalName })} error={problemOf('legalName')} />
      <TextAnswer
        field="companyNumber"
        label="Company number"
        value={answers.companyNumber}
        onChange={(companyNumber) => onChange({ companyNumber })}
        error={problemOf('companyNumber')}
        mono
      />
      <TextAnswer
        field="incorporatedOn"
        label="Incorporation date"
        type="date"
        value={answers.incorporatedOn}
        onChange={(incorporatedOn) => onChange({ incorporatedOn })}
        error={problemOf('incorporatedOn')}
      />
      <TextAnswer field="sicCode" label="SIC code" help="Optional." value={answers.sicCode} onChange={(sicCode) => onChange({ sicCode })} />
      <TextAnswer
        field="registeredAddress"
        label="Registered address"
        value={answers.registeredAddress}
        onChange={(registeredAddress) => onChange({ registeredAddress })}
        error={problemOf('registeredAddress')}
        className="col-span-2"
      />
    </div>
  )
}
