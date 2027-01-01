import { use } from 'react'
import { RadioGroup, RadioGroupItem } from '@/web/components/ui/radio-group'
import { ReadOnly } from './read-only'

interface ChoiceChipsProps<Value extends string> {
  id: string
  labelId: string
  options: readonly Value[]
  labels: Record<Value, string>
  value: Value | undefined
  onChange: (value: Value) => void
  describedBy: string | undefined
  invalid: boolean
}

/**
 * One choice from a short row of pills (the canvas's volume bands): shadcn's RadioGroup, each radio
 * stretched invisibly over the pill that labels it, so a click or arrow key lands on the radio itself.
 */
export function ChoiceChips<Value extends string>({
  id,
  labelId,
  options,
  labels,
  value,
  onChange,
  describedBy,
  invalid,
}: ChoiceChipsProps<Value>) {
  const choose = (chosen: unknown) => {
    const option = options.find((o) => o === chosen)
    if (!option) throw new Error(`${String(chosen)} isn't one of the choices`)

    onChange(option)
  }

  return (
    <RadioGroup
      id={id}
      disabled={use(ReadOnly)}
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      aria-invalid={invalid ? true : undefined}
      value={value ?? null}
      onValueChange={choose}
      className="flex flex-wrap gap-1.5"
    >
      {options.map((option) => (
        <label key={option} className="choice-chip">
          <RadioGroupItem value={option} className="absolute inset-0 size-full rounded-full opacity-0" />
          {labels[option]}
        </label>
      ))}
    </RadioGroup>
  )
}
