import { Plus, X } from 'lucide-react'
import { buttonVariants } from '@/web/components/button-variants'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { Flag } from '@/web/components/flag'

export type PickOption<Value extends string> = { value: Value; label: string; flag: string }

interface MultiPickProps<Value extends string> {
  id: string
  labelId: string
  options: PickOption<Value>[]
  value: readonly Value[]
  onChange: (value: Value[]) => void
  /** The add button's words, e.g. "Add country". */
  addLabel: string
  describedBy: string | undefined
}

/** Several choices shown as removable chips with flags, and a menu to add more (canvas Business profile). */
export function MultiPick<Value extends string>({
  id,
  labelId,
  options,
  value,
  onChange,
  addLabel,
  describedBy,
}: MultiPickProps<Value>) {
  // In the order they were added, as the canvas lists them.
  const set = (option: Value, on: boolean) => onChange(on ? [...value, option] : value.filter((v) => v !== option))
  const chosen = value.flatMap((v) => options.filter((option) => option.value === v))

  return (
    <div
      id={id}
      role="group"
      aria-labelledby={labelId}
      aria-describedby={describedBy}
      className="flex flex-wrap items-center gap-1.5"
    >
      {chosen.map((option) => (
        <span key={option.value} className="pick-chip">
          <Flag flag={option.flag} />
          {option.label}
          <button
            type="button"
            aria-label={`Remove ${option.label}`}
            className="pick-chip-remove"
            onClick={() => set(option.value, false)}
          >
            <X aria-hidden="true" className="size-3" />
          </button>
        </span>
      ))}
      <DropdownMenu>
        <DropdownMenuTrigger className={buttonVariants({ variant: 'tertiary', size: 'sm' })}>
          <Plus aria-hidden="true" className="size-3.5" />
          {addLabel}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-72 w-60">
          {options.map((option) => (
            <DropdownMenuCheckboxItem
              key={option.value}
              checked={value.includes(option.value)}
              onCheckedChange={(on) => set(option.value, on)}
            >
              <Flag flag={option.flag} />
              {option.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
