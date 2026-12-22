import { useId, type ReactNode } from 'react'
import { InvestorType, LicenceType, Regulator, type EntityTypeAnswers } from '@/contract'
import type { EntityTypeField } from '@/domain/entity-type'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { FieldError } from '@/web/components/field'
import { Segmented } from '@/web/components/segmented'
import { fieldId } from './field-id'
import { ChoiceField, TextAnswer } from './section-fields'

type FieldsProps = {
  entityName: string
  answers: EntityTypeAnswers
  onChange: (change: EntityTypeAnswers) => void
  /** The message for a question while it needs fixing. */
  problemOf: (field: EntityTypeField) => string | undefined
}

type ClientMoney = 'yes' | 'no'

const CLIENT_MONEY: { value: ClientMoney; label: string }[] = [
  { value: 'yes', label: 'Yes, safeguarded' },
  { value: 'no', label: 'No' },
]

function clientMoneyOf(holds: boolean | undefined): ClientMoney | undefined {
  if (holds === undefined) return undefined

  return holds ? 'yes' : 'no'
}

/** A fintech's regulatory details (canvas Entity type, Fintech). */
export function LicenceFields({ entityName, answers, onChange, problemOf }: FieldsProps) {
  return (
    <FollowUpCard title="Your licence" intro={`Because ${entityName} is a fintech, we also need its regulatory details.`}>
      <ChoiceField
        field="licenceType"
        label="Licence type"
        options={LicenceType.options}
        value={answers.licenceType}
        onChange={(v) => onChange({ licenceType: LicenceType.parse(v) })}
        error={problemOf('licenceType')}
      />
      <ChoiceField
        field="regulator"
        label="Regulator"
        options={Regulator.options}
        value={answers.regulator}
        onChange={(v) => onChange({ regulator: Regulator.parse(v) })}
        error={problemOf('regulator')}
      />
      <TextAnswer
        field="licenceNumber"
        label="Licence or firm reference number"
        help="As shown on the regulator’s register."
        value={answers.licenceNumber}
        onChange={(licenceNumber) => onChange({ licenceNumber })}
        error={problemOf('licenceNumber')}
        mono
      />
      <div id={fieldId('holdsClientMoney')} className="flex flex-col gap-1.5">
        {/* The buttons are a group named by this same question, so it is said once. */}
        <span aria-hidden="true" className="text-table font-medium">
          Do you hold client money?
        </span>
        <Segmented
          label="Do you hold client money?"
          options={CLIENT_MONEY}
          value={clientMoneyOf(answers.holdsClientMoney)}
          onChange={(v) => onChange({ holdsClientMoney: v === 'yes' })}
          describedBy={describedBy(fieldId('holdsClientMoney'), undefined, problemOf('holdsClientMoney'))}
          className="h-[34px] self-start"
        />
        {problemOf('holdsClientMoney') && <FieldError id={`${fieldId('holdsClientMoney')}-error`}>{problemOf('holdsClientMoney')}</FieldError>}
      </div>
    </FollowUpCard>
  )
}

/** A fund's administrator and investors. The canvas has no board for it; it follows the fintech card. */
export function FundFields({ entityName, answers, onChange, problemOf }: FieldsProps) {
  return (
    <FollowUpCard title="Your fund" intro={`Because ${entityName} is a fund or holding company, we also need to know who runs it and who invests in it.`}>
      <TextAnswer
        field="fundAdministrator"
        label="Fund administrator"
        help="The firm that keeps the fund’s books and investor records."
        value={answers.fundAdministrator}
        onChange={(fundAdministrator) => onChange({ fundAdministrator })}
        error={problemOf('fundAdministrator')}
      />
      <InvestorChoice value={answers.investorTypes ?? []} onChange={(investorTypes) => onChange({ investorTypes })} error={problemOf('investorTypes')} />
    </FollowUpCard>
  )
}

function FollowUpCard({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className="card flex flex-col gap-3.5 p-4 shadow-none">
      <div className="flex flex-col gap-0.5">
        <h2 id={titleId} className="text-section font-semibold">
          {title}
        </h2>
        <p className="text-table text-ink-muted">{intro}</p>
      </div>
      <div className="grid grid-cols-2 gap-3.5">{children}</div>
    </section>
  )
}

type InvestorChoiceProps = { value: InvestorType[]; onChange: (value: InvestorType[]) => void; error: string | undefined }

function InvestorChoice({ value, onChange, error }: InvestorChoiceProps) {
  // In the options' order, so unticking and ticking again leaves the answer as it was.
  const toggle = (type: InvestorType, on: boolean) => onChange(InvestorType.options.filter((t) => (t === type ? on : value.includes(t))))

  return (
    <fieldset id={fieldId('investorTypes')} aria-describedby={describedBy(fieldId('investorTypes'), undefined, error)} className="col-span-2 flex flex-col gap-2">
      <legend className="mb-2 text-table font-medium">Who invests in it?</legend>
      <div className="grid grid-cols-2 gap-2">
        {InvestorType.options.map((type) => (
          <label key={type} className="flex items-center gap-2 text-table">
            <Checkbox checked={value.includes(type)} onCheckedChange={(on) => toggle(type, on)} />
            {type}
          </label>
        ))}
      </div>
      {error && <FieldError id={`${fieldId('investorTypes')}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
