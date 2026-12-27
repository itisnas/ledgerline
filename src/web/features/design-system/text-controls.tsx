import { useId, type ComponentProps } from 'react'
import { CodeInput } from '@/web/components/code-input'
import { FieldError } from '@/web/components/field'
import { SearchInput } from '@/web/components/search-input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { TextField } from '@/web/components/text-field'
import { Textarea } from '@/web/components/textarea'
import { cn } from '@/web/lib/utils'
import { Box, BOX } from './control-box'
import { LABEL } from './shared'

export function TextFields() {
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

export function OtherInputs() {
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

interface SelectDemoProps extends Pick<ComponentProps<typeof SelectTrigger>, 'size' | 'disabled' | 'aria-invalid'> {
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

export function Selects() {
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
