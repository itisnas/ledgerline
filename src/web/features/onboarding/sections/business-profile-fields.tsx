import type { ReactNode } from 'react'
import { DESCRIPTION_MAX, PaymentPurpose } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { ChoiceChips } from '@/web/components/choice-chips'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldError, FieldLabel } from '@/web/components/field'
import { MultiPick, type PickOption } from '@/web/components/multi-pick'
import { Textarea } from '@/web/components/textarea'
import { fieldId } from './field-id'
import { HelpAndError } from './section-fields'

type DescriptionProps = { label: string; value: string | undefined; onChange: (value: string) => void; error: string | undefined }

/** What the business does, with how much room is left (canvas: "182 of 500 characters"). */
export function DescriptionAnswer({ label, value = '', onChange, error }: DescriptionProps) {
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

type QuestionProps = { field: string; label: string; help?: string; error: string | undefined }

/** The ids a question gives the group of controls that answers it. */
type QuestionIds = { id: string; labelId: string; describedBy: string | undefined }

type QuestionFrameProps = QuestionProps & { children: (ids: QuestionIds) => ReactNode }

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

type PickQuestionProps<Value extends string> = QuestionProps & {
  options: PickOption<Value>[]
  value: readonly Value[] | undefined
  onChange: (value: Value[]) => void
  addLabel: string
}

export function PickQuestion<Value extends string>({ options, value = [], onChange, addLabel, ...question }: PickQuestionProps<Value>) {
  return (
    <Question {...question}>
      {(ids) => <MultiPick {...ids} options={options} value={value} onChange={onChange} addLabel={addLabel} />}
    </Question>
  )
}

type ChipsQuestionProps<Value extends string> = QuestionProps & { options: readonly Value[]; value: Value | undefined; onChange: (value: Value) => void }

export function ChipsQuestion<Value extends string>({ options, value, onChange, ...question }: ChipsQuestionProps<Value>) {
  return (
    <Question {...question}>
      {(ids) => <ChoiceChips {...ids} options={options} value={value} onChange={onChange} invalid={Boolean(question.error)} />}
    </Question>
  )
}

/** Each purpose in the canvas's words, with what it covers. */
const PURPOSES: Record<PaymentPurpose, string> = {
  'Paying suppliers': 'Invoices from manufacturers and vendors',
  'Receiving customer payments': 'From the businesses you sell to',
  'Currency exchange': 'Converting for trade',
  Payroll: 'Paying your own staff',
  Intercompany: 'Between your own entities',
  Investments: 'Moving money to invest',
}

type PurposesProps = { value: readonly PaymentPurpose[] | undefined; onChange: (value: PaymentPurpose[]) => void; error: string | undefined }

export function PurposeCards({ value = [], onChange, error }: PurposesProps) {
  const id = fieldId('purposes')
  // In the options' order, so unticking and ticking again leaves the answer as it was.
  const set = (purpose: PaymentPurpose, on: boolean) => onChange(PaymentPurpose.options.filter((p) => (p === purpose ? on : value.includes(p))))

  return (
    <fieldset id={id} aria-describedby={describedBy(id, undefined, error)} className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-table font-medium">
        What will you use Ledgerline for?
      </legend>
      <div className="grid grid-cols-3 gap-2">
        {PaymentPurpose.options.map((purpose) => (
          <label key={purpose} className="check-card">
            <Checkbox checked={value.includes(purpose)} onCheckedChange={(on) => set(purpose, on)} className="mt-0.5" />
            <span className="flex min-w-0 flex-col">
              <span className="text-table font-medium">{purpose}</span>
              <span className="text-caption text-ink-muted">{PURPOSES[purpose]}</span>
            </span>
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
