import { Building2, Wallet } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { MONTHLY_VOLUME, MonthlyVolume } from '@/contract/onboarding'
import { Checkbox } from '@/web/components/checkbox'
import { ChoiceChips } from '@/web/components/choice-chips'
import { FieldError } from '@/web/components/field'
import { RadioCard, RadioCards, RadioRow } from '@/web/components/radio-cards'
import { ReadOnly } from '@/web/components/read-only'
import { Box } from './control-box'
import { LABEL } from './shared'
import { MONTHLY_VOLUME_LABEL } from '@/web/lib/answer-labels'

type CheckboxDemo = ComponentProps<typeof Checkbox> & { state: string; 'data-demo-focus'?: string }

const CHECKBOXES: CheckboxDemo[] = [
  { state: 'Off' },
  { state: 'On', defaultChecked: true },
  { state: 'Focus', 'data-demo-focus': '' },
  { state: 'Error', 'aria-invalid': true },
  { state: 'Disabled', disabled: true },
  { state: 'Disabled, on', disabled: true, defaultChecked: true },
]

export function Checkboxes() {
  const labelId = useId()

  return (
    <Box title="Checkbox" titleId={labelId}>
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-6">
        {CHECKBOXES.map(({ state, ...checkbox }) => (
          <label key={state} className="flex items-center gap-2 text-table">
            <Checkbox {...checkbox} />
            {state}
          </label>
        ))}
      </div>
    </Box>
  )
}

interface RadioDemoProps extends ComponentProps<typeof RadioCards> {
  label: string
  error?: string
  children: ReactNode
}

function RadioDemo({ label, error, children, ...group }: RadioDemoProps) {
  const labelId = useId()
  const errorId = useId()

  return (
    <Box title={label} titleId={labelId}>
      <RadioCards
        aria-labelledby={labelId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error && errorId}
        {...group}
      >
        {children}
      </RadioCards>
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Box>
  )
}

function BusinessCards() {
  return (
    <>
      <RadioCard
        value="company"
        title="Private limited company"
        description="Limited by shares and registered at Companies House."
        icon={Building2}
      />
      <RadioCard
        value="fintech"
        title="Fintech"
        description="You hold or move money for your own clients."
        icon={Wallet}
      />
    </>
  )
}

function ChipsDemo({ label }: { label: string }) {
  const id = useId()
  const labelId = useId()
  const [volume, setVolume] = useState<MonthlyVolume>(MONTHLY_VOLUME['100k_to_500k'])

  return (
    <>
      <span id={labelId} className={LABEL}>
        {label}
      </span>
      <ChoiceChips
        id={id}
        labelId={labelId}
        options={MonthlyVolume.options}
        labels={MONTHLY_VOLUME_LABEL}
        value={volume}
        onChange={setVolume}
        describedBy={undefined}
        invalid={false}
      />
    </>
  )
}

export function RadioGroups() {
  return (
    <div className="grid grid-cols-2 gap-4">
      <RadioDemo label="Radio cards" defaultValue="company">
        <BusinessCards />
      </RadioDemo>
      <RadioDemo label="Radio cards, disabled" defaultValue="company" disabled>
        <BusinessCards />
      </RadioDemo>
      <RadioDemo label="Radio cards, compact" defaultValue="passport">
        <RadioCard value="passport" title="Passport" description="The photo page" />
        <RadioCard value="licence" title="Driving licence" description="Front and back" />
      </RadioDemo>
      <RadioDemo label="Radio rows" defaultValue="risk" className="grid-cols-1 gap-1.5">
        <RadioRow value="risk" label="Outside our risk appetite" />
        <RadioRow value="documents" label="Documents not genuine" />
      </RadioDemo>
      <RadioDemo label="Radio rows, error" error="Choose a reason" className="grid-cols-1 gap-1.5">
        <RadioRow value="risk" label="Outside our risk appetite" />
        <RadioRow value="documents" label="Documents not genuine" />
      </RadioDemo>
      <Box title="Choice chips">
        <ChipsDemo label="Default" />
        <ReadOnly value={true}>
          <ChipsDemo label="Read-only" />
        </ReadOnly>
      </Box>
    </div>
  )
}
