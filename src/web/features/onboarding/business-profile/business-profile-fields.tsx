import type { ReactNode } from 'react'
import { DESCRIPTION_MAX, PaymentPurpose } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { ChoiceChips } from '@/web/components/choice-chips'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { MultiPick, type PickOption } from '@/web/components/multi-pick'
import { Textarea } from '@/web/components/textarea'
import { fieldId } from '../sections/field-id'
import { HelpAndError } from '../sections/section-fields'
import { PAYMENT_PURPOSE_LABEL } from '@/web/lib/answer-labels'

/** What the business does, with how much room is left (canvas: "182 of 500 characters"). */
export function DescriptionAnswer({ label }: { label: string }) {
  const { value = '', onChange, error } = useBoundField<string | undefined>()
  const id = fieldId('description')
  const help = `One or two sentences, in your own words. ${value.length} of ${DESCRIPTION_MAX} characters.`

  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        value={value}
        maxLength={DESCRIPTION_MAX}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, help, error)}
      />
      <HelpAndError id={id} help={help} error={error} />
    </Field>
  )
}

interface QuestionProps {
  label: string
  help?: string
}

/** The ids a question gives the group of controls that answers it. */
type QuestionIds = { id: string; labelId: string; describedBy: string | undefined }

interface QuestionFrameProps extends QuestionProps {
  field: string
  error: string | undefined
  children: (ids: QuestionIds) => ReactNode
}

/** A question answered with a group of controls: its label names the group, its help and error describe it. */
function Question({ field, label, help, error, children }: QuestionFrameProps) {
  const id = fieldId(field)
  const labelId = `${id}-label`

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-table font-medium">
        {label}
      </span>
      {children({ id, labelId, describedBy: describedBy(id, help, error) })}
      <HelpAndError id={id} help={help} error={error} />
    </div>
  )
}

interface PickQuestionProps<Value extends string> extends QuestionProps {
  options: PickOption<Value>[]
  addLabel: string
}

/** Several answers picked from a list. */
export function PickQuestion<Value extends string>({ options, addLabel, ...question }: PickQuestionProps<Value>) {
  const { name, value = [], onChange, error } = useBoundField<Value[] | undefined>()

  return (
    <Question {...question} field={name} error={error}>
      {(ids) => <MultiPick {...ids} options={options} value={value} onChange={onChange} addLabel={addLabel} />}
    </Question>
  )
}

interface ChipsQuestionProps<Value extends string> extends QuestionProps {
  options: readonly Value[]
  labels: Record<Value, string>
}

/** One answer picked from a row of chips. */
export function ChipsQuestion<Value extends string>({ options, labels, ...question }: ChipsQuestionProps<Value>) {
  const { name, value, onChange, error } = useBoundField<Value | undefined>()

  return (
    <Question {...question} field={name} error={error}>
      {(ids) => (
        <ChoiceChips
          {...ids}
          options={options}
          labels={labels}
          value={value}
          onChange={onChange}
          invalid={Boolean(error)}
        />
      )}
    </Question>
  )
}

/** What each purpose covers, in the canvas's words. */
const PURPOSES: Record<PaymentPurpose, string> = {
  supplier_payments: 'Invoices from manufacturers and vendors',
  customer_payments: 'From the businesses you sell to',
  currency_exchange: 'Converting for trade',
  payroll: 'Paying your own staff',
  intercompany: 'Between your own entities',
  investments: 'Moving money to invest',
}

/** What the account is for. */
export function PurposeCards() {
  const { value = [], onChange, error } = useBoundField<PaymentPurpose[] | undefined>()
  const id = fieldId('purposes')
  // In the options' order, so unticking and ticking again leaves the answer as it was.
  const set = (purpose: PaymentPurpose, on: boolean) =>
    onChange(PaymentPurpose.options.filter((p) => (p === purpose ? on : value.includes(p))))

  return (
    <fieldset id={id} aria-describedby={describedBy(id, undefined, error)} className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-table font-medium">What will you use Ledgerline for?</legend>
      <div className="grid grid-cols-3 gap-2">
        {PaymentPurpose.options.map((purpose) => (
          <label key={purpose} className="check-card">
            <Checkbox checked={value.includes(purpose)} onCheckedChange={(on) => set(purpose, on)} className="mt-0.5" />
            <span className="flex min-w-0 flex-col">
              <span className="text-table font-medium">{PAYMENT_PURPOSE_LABEL[purpose]}</span>
              <span className="text-caption text-ink-muted">{PURPOSES[purpose]}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
