import type { CompanyDetailsAnswers } from '@/contract'
import type { CompanyField } from '@/domain/company-details'
import { formatFullDate } from '@/web/lib/format'
import { TextAnswer } from './section-fields'

type RegisteredDetailsProps = {
  answers: CompanyDetailsAnswers
  onChange: (change: CompanyDetailsAnswers) => void
  problemOf: (field: CompanyField) => string | undefined
  /** Back to the search, for a UK company entered by hand. */
  onSearchInstead: (() => void) | undefined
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
