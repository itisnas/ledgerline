import { Building2, Wallet } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { MonthlyVolume } from '@/contract/onboarding'
import { Checkbox } from '@/web/components/checkbox'
import { ChoiceChips } from '@/web/components/choice-chips'
import { CodeInput } from '@/web/components/code-input'
import { FieldError } from '@/web/components/field'
import { RadioCard, RadioCards, RadioRow } from '@/web/components/radio-cards'
import { ReadOnly } from '@/web/components/read-only'
import { SearchInput } from '@/web/components/search-input'
import { Segmented } from '@/web/components/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import {
  SegmentTabsList,
  SegmentTabsTrigger,
  TabCount,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/web/components/tabs'
import { TextField } from '@/web/components/text-field'
import { Textarea } from '@/web/components/textarea'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

// Uncontrolled where the control allows it: nothing here is sent anywhere. Focus is forced with data attributes (see
// index.css), as the buttons' is.

const BOX = cn(CARD, 'flex flex-col gap-3 p-4')

/** One control's box, under its name. */
function Box({ title, titleId, children }: { title: string; titleId?: string; children: ReactNode }) {
  return (
    <div className={BOX}>
      <span id={titleId} className="text-table font-medium">
        {title}
      </span>
      {children}
    </div>
  )
}

function TextFields() {
  return (
    <div className={cn(BOX, 'grid grid-cols-5 items-start gap-4')}>
      <TextField label="Default" placeholder="Search payees" help="Name, IBAN or reference" />
      <TextField label="Focus" defaultValue="Northwind" help="Name, IBAN or reference" data-demo-focus="" />
      <TextField
        label="Error"
        defaultValue="GB29 LDGR 4012 3456 7890 1"
        error="IBAN checksum is invalid. Check the last two digits."
      />
      <TextField label="Disabled" defaultValue="INV-2291" disabled />
      <TextField label="Read-only" defaultValue="LDGRGB2L" help="From Companies House" className="font-mono" readOnly />
    </div>
  )
}

/** Code boxes do nothing on this page; they only show the layout. */
function noop() {}

function OtherInputs() {
  const errorId = useId()

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
      <div className={BOX}>
        <span className={LABEL}>Search</span>
        <SearchInput aria-label="Search payees" placeholder="Search payees" value="" />
        <span className={LABEL}>Code · default and disabled</span>
        <CodeInput label="Code" onChange={noop} onComplete={noop} />
        <CodeInput label="Code, disabled" onChange={noop} onComplete={noop} disabled />
      </div>
      <div className={BOX}>
        <span className={LABEL}>Textarea</span>
        <Textarea aria-label="Textarea" placeholder="What does the business do?" />
        <Textarea aria-label="Textarea, focus" defaultValue="Wholesale" data-demo-focus="" />
        <Textarea aria-label="Textarea, read-only" defaultValue="Wholesale of office supplies." readOnly />
      </div>
      <div className={BOX}>
        <span className={LABEL}>Textarea, error</span>
        <Textarea aria-label="Textarea, error" aria-invalid aria-describedby={errorId} />
        <FieldError id={errorId}>Enter an explanation for the client</FieldError>
      </div>
    </div>
  )
}

const CURRENCIES = [
  { value: 'GBP', label: 'GBP · Pound sterling' },
  { value: 'EUR', label: 'EUR · Euro' },
  { value: 'USD', label: 'USD · US dollar' },
]

type SelectDemoProps = Pick<ComponentProps<typeof SelectTrigger>, 'size' | 'disabled' | 'aria-invalid'> & {
  state: string
  chosen?: string
  'data-demo-focus'?: string
}

function SelectDemo({ state, chosen, ...trigger }: SelectDemoProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className={LABEL}>{state}</span>
      <Select items={CURRENCIES} defaultValue={chosen ?? null}>
        <SelectTrigger aria-label={`Select, ${state.toLowerCase()}`} className="w-full" {...trigger}>
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {CURRENCIES.map(({ value, label }) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function Selects() {
  return (
    <Box title="Select">
      <div className="grid grid-cols-6 gap-4">
        <SelectDemo state="Default" chosen="GBP" />
        <SelectDemo state="Small" chosen="GBP" size="sm" />
        <SelectDemo state="Nothing chosen" />
        <SelectDemo state="Focus" chosen="GBP" data-demo-focus="" />
        <SelectDemo state="Error" aria-invalid />
        <SelectDemo state="Disabled" chosen="GBP" disabled />
      </div>
    </Box>
  )
}

type CheckboxDemo = ComponentProps<typeof Checkbox> & { state: string; 'data-demo-focus'?: string }

const CHECKBOXES: CheckboxDemo[] = [
  { state: 'Off' },
  { state: 'On', defaultChecked: true },
  { state: 'Focus', 'data-demo-focus': '' },
  { state: 'Error', 'aria-invalid': true },
  { state: 'Disabled', disabled: true },
  { state: 'Disabled, on', disabled: true, defaultChecked: true },
]

function Checkboxes() {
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

type RadioDemoProps = ComponentProps<typeof RadioCards> & { label: string; error?: string; children: ReactNode }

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
  const [volume, setVolume] = useState<MonthlyVolume>(MonthlyVolume.options[1])

  return (
    <>
      <span id={labelId} className={LABEL}>
        {label}
      </span>
      <ChoiceChips
        id={id}
        labelId={labelId}
        options={MonthlyVolume.options}
        value={volume}
        onChange={setVolume}
        describedBy={undefined}
        invalid={false}
      />
    </>
  )
}

function RadioGroups() {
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

const ROLES = ['Administrator', 'Approver', 'Reviewer', 'Viewer'].map((role) => ({ value: role, label: role }))

function SegmentedDemo({ label, initial, error }: { label: string; initial?: string; error?: string }) {
  const [role, setRole] = useState(initial)
  const errorId = useId()

  return (
    <>
      <Segmented
        label={label}
        value={role}
        options={ROLES}
        onChange={setRole}
        describedBy={error && errorId}
        className="self-start"
      />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </>
  )
}

const PAYMENT_TABS = [
  { value: 'all', label: 'All', count: 26 },
  { value: 'awaiting', label: 'Awaiting approval', count: 5 },
  { value: 'drafts', label: 'Drafts', count: 2 },
]

function Switchers() {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-3">
      <Box title="Segmented control">
        <SegmentedDemo label="Role" initial="Administrator" />
        <span className={LABEL}>Nothing chosen, with its error</span>
        <SegmentedDemo label="Role, error" error="Choose a role" />
      </Box>
      <Box title="Tabs">
        <Tabs defaultValue="all">
          <TabsList aria-label="Tabs">
            {PAYMENT_TABS.map(({ value, label, count }) => (
              <TabsTrigger key={value} value={value} data-demo-focus={value === 'drafts' ? '' : undefined}>
                {label} <TabCount count={count} />
              </TabsTrigger>
            ))}
          </TabsList>
          {PAYMENT_TABS.map(({ value, label }) => (
            <TabsContent key={value} value={value} className="text-table text-ink-muted">
              {label}: the arrow keys move between tabs. Drafts shows focus.
            </TabsContent>
          ))}
        </Tabs>
      </Box>
      <Box title="Tabs as segments">
        <Tabs defaultValue="local">
          <SegmentTabsList aria-label="Tabs as segments" className="self-start">
            <SegmentTabsTrigger value="local">Local (UK)</SegmentTabsTrigger>
            <SegmentTabsTrigger value="international" data-demo-focus="">
              International
            </SegmentTabsTrigger>
          </SegmentTabsList>
          <TabsContent value="local" className="text-table text-ink-muted">
            Account number and sort code.
          </TabsContent>
          <TabsContent value="international" className="text-table text-ink-muted">
            IBAN and SWIFT/BIC.
          </TabsContent>
        </Tabs>
      </Box>
    </div>
  )
}

export function FormControlSection() {
  return (
    <Section
      n="06"
      title="Form controls"
      note="Inputs 32px, 8px radius, 13px text. Inline validation under the field, in words that say what to do."
    >
      <TextFields />
      <OtherInputs />
      <Selects />
      <Checkboxes />
      <RadioGroups />
      <Switchers />
    </Section>
  )
}
