import type { CompanyDetailsAnswers } from '@/contract'
import { formatFullDate } from '@/web/lib/format'
import { TextAnswer } from '../sections/section-fields'

/** The register's answers, which only Companies House can change. */
export function FromRegister({ answers }: { answers: CompanyDetailsAnswers }) {
  const noChange = () => undefined

  return (
    <div className="form-grid">
      <TextAnswer field="legalName" label="Legal name" value={answers.legalName} onChange={noChange} readOnly />
      <TextAnswer
        field="companyNumber"
        label="Company number"
        value={answers.companyNumber}
        onChange={noChange}
        readOnly
        mono
      />
      <TextAnswer
        field="incorporatedOn"
        label="Incorporation date"
        value={answers.incorporatedOn && formatFullDate(answers.incorporatedOn)}
        onChange={noChange}
        readOnly
      />
      <TextAnswer field="sicCode" label="SIC code" value={answers.sicCode} onChange={noChange} readOnly />
      <TextAnswer
        field="registeredAddress"
        label="Registered address"
        value={answers.registeredAddress}
        onChange={noChange}
        readOnly
        className="col-span-2"
      />
    </div>
  )
}
