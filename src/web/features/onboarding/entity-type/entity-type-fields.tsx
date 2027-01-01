import { useId, type ReactNode } from 'react'
import { InvestorType } from '@/contract'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { FieldError } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { Segmented } from '@/web/components/segmented'
import { fieldId } from '../sections/field-id'
import { INVESTOR_TYPE_LABEL } from '@/web/lib/answer-labels'

type ClientMoney = 'yes' | 'no'

const CLIENT_MONEY: { value: ClientMoney; label: string }[] = [
  { value: 'yes', label: 'Yes, safeguarded' },
  { value: 'no', label: 'No' },
]

function clientMoneyOf(holds: boolean | undefined): ClientMoney | undefined {
  if (holds === undefined) return undefined

  return holds ? 'yes' : 'no'
}

interface FollowUpCardProps {
  title: string
  intro: string
  children: ReactNode
}

export function FollowUpCard({ title, intro, children }: FollowUpCardProps) {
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

/** Whether a fintech holds client money. */
export function ClientMoneyQuestion() {
  const { value, onChange, error } = useBoundField<boolean | undefined>()
  const id = fieldId('holdsClientMoney')

  return (
    <div id={id} className="flex flex-col gap-1.5">
      {/* The buttons are a group named by this same question, so it is said once. */}
      <span aria-hidden="true" className="text-table font-medium">
        Do you hold client money?
      </span>
      <Segmented
        label="Do you hold client money?"
        options={CLIENT_MONEY}
        value={clientMoneyOf(value)}
        onChange={(v) => onChange(v === 'yes')}
        describedBy={describedBy(id, undefined, error)}
        // As tall as the licence field beside it.
        className="h-8 self-start"
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}

/** Who invests in a fund. */
export function InvestorChoice() {
  const { value = [], onChange, error } = useBoundField<InvestorType[] | undefined>()
  // In the options' order, so unticking and ticking again leaves the answer as it was.
  const toggle = (type: InvestorType, on: boolean) =>
    onChange(InvestorType.options.filter((t) => (t === type ? on : value.includes(t))))

  return (
    <fieldset
      id={fieldId('investorTypes')}
      aria-describedby={describedBy(fieldId('investorTypes'), undefined, error)}
      className="col-span-2 flex flex-col gap-2"
    >
      <legend className="mb-2 text-table font-medium">Who invests in it?</legend>
      <div className="grid grid-cols-2 gap-2">
        {InvestorType.options.map((type) => (
          <label key={type} className="flex items-center gap-2 text-table">
            <Checkbox checked={value.includes(type)} onCheckedChange={(on) => toggle(type, on)} />
            {INVESTOR_TYPE_LABEL[type]}
          </label>
        ))}
      </div>
      {error && <FieldError id={`${fieldId('investorTypes')}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
