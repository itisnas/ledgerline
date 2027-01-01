import {
  RISK_FACTOR,
  OverrideRiskRequest,
  RiskRating,
  type CaseFile,
  type Me,
  type RiskFactor,
  type RiskFactorName,
  type Screening,
} from '@/contract'
import { RISK_RATING_LABEL } from '@/domain/compliance/labels'
import { overrideRefusal, screeningFinding, whatResolvingWouldDo } from '@/domain/compliance/risk'
import { Button } from '@/web/components/button'
import { Refused } from '@/web/components/access'
import { RiskBadge } from '@/web/components/badges'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { Segmented } from '@/web/components/segmented'
import { useToggle } from '@/web/lib/use-toggle'
import { cn } from '@/web/lib/utils'
import { useOverrideRisk } from '../api'
import { SectionHeading } from '../section-heading'
import { ENTITY_KIND_LABEL, INDUSTRY_LABEL, volumeInPounds } from '@/web/lib/answer-labels'
import { COUNTRIES } from '@/domain/onboarding/countries'

const RATINGS = RiskRating.options.map((rating) => ({ value: rating, label: RISK_RATING_LABEL[rating] }))

const RISK_FACTOR_LABEL: Record<RiskFactorName, string> = {
  country_risk: 'Country risk',
  industry: 'Industry',
  expected_volumes: 'Expected volumes',
  entity_type: 'Entity type',
  screening: 'Screening',
}

const REASON_HELP = 'Kept in the audit log. The client never sees it.'

function RatingField() {
  const { value, onChange } = useBoundField<RiskRating>()

  return <Segmented label="Rating" value={value} options={RATINGS} onChange={onChange} className="self-start" />
}

interface OverrideFormProps {
  file: CaseFile
  onDone: () => void
}

/** A lead's rating and why (canvas CmpRisk, the override card), held to the API's own rule. */
function OverrideForm({ file, onDone }: OverrideFormProps) {
  const overrideRisk = useOverrideRisk(file.application.id)
  const form = useAppForm({
    defaultValues: { rating: file.item.risk, reason: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: OverrideRiskRequest },
    onSubmit: ({ value }) => overrideRisk.mutate(OverrideRiskRequest.parse(value), { onSuccess: onDone }),
  })

  return (
    <form.AppForm>
      <form.Form className="card flex flex-col gap-3 border-primary-text p-4">
        <span className="text-card-title font-semibold">Override rating · leads only</span>
        <form.AppField name="rating">{() => <RatingField />}</form.AppField>
        <form.AppField name="reason">
          {(field) => <field.TextareaField label="Reason" help={REASON_HELP} />}
        </form.AppField>
        <div className="flex justify-end gap-2">
          <Button variant="tertiary" size="sm" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={overrideRisk.isPending}>
            Save override
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

/** What a factor counted, in words. */
function valueText(factor: RiskFactor, screening: Screening | undefined) {
  if (factor.name === RISK_FACTOR.screening) return screeningFinding(screening)
  if (factor.value === undefined) return 'Not given'

  switch (factor.name) {
    case RISK_FACTOR.country_risk:
      return COUNTRIES[factor.value].name
    case RISK_FACTOR.industry:
      return INDUSTRY_LABEL[factor.value]
    case RISK_FACTOR.expected_volumes:
      return `${volumeInPounds(factor.value)} a month`
    case RISK_FACTOR.entity_type:
      return ENTITY_KIND_LABEL[factor.value]
  }
}

function FactorRow({ factor, screening }: { factor: RiskFactor; screening?: Screening }) {
  const raisedByScreening = factor.name === RISK_FACTOR.screening && factor.adds > 0

  return (
    <tr className={cn('border-b border-line last:border-b-0', raisedByScreening && 'bg-warning-bg')}>
      <td className={cn('px-4 py-2.5', raisedByScreening && 'font-medium')}>{RISK_FACTOR_LABEL[factor.name]}</td>
      <td className={cn('px-4 py-2.5', !raisedByScreening && 'text-ink-muted')}>{valueText(factor, screening)}</td>
      <td
        className={cn('w-16 px-4 py-2.5 text-end tabular-nums', raisedByScreening && 'font-semibold')}
      >{`+${factor.adds}`}</td>
    </tr>
  )
}

/** What each factor adds to the score. */
function FactorTable({ factors, screening }: { factors: RiskFactor[]; screening?: Screening }) {
  return (
    <table aria-label="Risk factors" className="w-full text-table">
      <thead>
        <tr className="border-b border-line text-caption text-ink-muted">
          <th scope="col" className="px-4 py-2 text-start font-normal">
            Factor
          </th>
          <th scope="col" className="px-4 py-2 text-start font-normal">
            Value
          </th>
          <th scope="col" className="w-16 px-4 py-2 text-end font-normal">
            Adds
          </th>
        </tr>
      </thead>
      <tbody>
        {factors.map((factor) => (
          <FactorRow key={factor.name} factor={factor} screening={screening} />
        ))}
      </tbody>
    </table>
  )
}

interface RiskPanelProps {
  file: CaseFile
  me: Me
}

/** The automatic rating and its factors, and a lead's override (canvas CmpRisk). */
export function RiskPanel({ file, me }: RiskPanelProps) {
  const [overriding, override] = useToggle()
  const { risk } = file
  const refusal = me.title === undefined ? 'not a lead' : overrideRefusal(me.title, file.application, file.approvals)
  const resolvingExplained = whatResolvingWouldDo(file.application, file.screening)

  return (
    <>
      <SectionHeading title="Risk assessment" detail={`Automatic, from ${risk.factors.length} factors`} />
      <div className="card overflow-hidden">
        <div className="card-header">
          <span className="flex items-center gap-2.5">
            <span className="text-card-title font-semibold">Automatic rating</span>
            <RiskBadge risk={risk.automatic} />
            <span className="text-table text-ink-muted">{`Score ${risk.score} of 100`}</span>
          </span>
          {!refusal && (
            <Button variant="secondary" size="sm" aria-expanded={overriding} onClick={override.toggle}>
              Override rating…
            </Button>
          )}
          {refusal === 'has an approval' && (
            <Refused reason="The rating can’t change once the case has an approval.">
              <Button variant="secondary" size="sm">
                Override rating…
              </Button>
            </Refused>
          )}
        </div>
        <FactorTable factors={risk.factors} screening={file.screening} />
      </div>
      {overriding && <OverrideForm file={file} onDone={override.off} />}
      {risk.override && (
        <p className="text-table">{`${risk.override.by.name} set it to ${RISK_RATING_LABEL[risk.override.rating]}: ${risk.override.reason}`}</p>
      )}
      {resolvingExplained && <p className="text-table text-ink-muted">{resolvingExplained}</p>}
      <p className="text-caption text-ink-muted">
        Low 0–34 · Medium 35–64 · High 65 and over. High needs a second approval from a lead. An override keeps the
        original in the audit log.
      </p>
    </>
  )
}
