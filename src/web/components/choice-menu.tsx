import { ChevronDown, type LucideIcon } from 'lucide-react'
import { Button } from '@/web/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { useRefusal } from '@/web/components/refusal'
import { cn } from '@/web/lib/utils'
import { ACTIVE_FILTER } from './active-filter'

type Choice = { value: string; label: string }

interface ChoiceMenuProps {
  /** Before the choice on the button, e.g. "Action: all"; without one the button shows the choice alone. */
  name?: string
  icon?: LucideIcon
  value: string
  choices: Choice[]
  /** Tinted, where a row's active filters stand out from the ones that aren't (canvas TransactionsRunning). */
  active?: boolean
  onChoose: (value: string) => void
}

const sentenceCase = (label: string) => label.charAt(0).toUpperCase() + label.slice(1)

/** A filter that picks one of its choices, the button saying which (canvas CmpQueue's Submitted, CmpAudit's). */
export function ChoiceMenu({ name, icon: Icon, value, choices, active = false, onChoose }: ChoiceMenuProps) {
  const chosen = choices.find((choice) => choice.value === value)?.label ?? value
  const refused = useRefusal()

  const label = (
    <>
      {Icon && <Icon aria-hidden="true" className="size-3.5 text-ink-muted" />}
      {name ? `${name}: ${chosen}` : sentenceCase(chosen)}
      {!Icon && <ChevronDown aria-hidden="true" className="size-3.5 text-ink-muted" />}
    </>
  )

  // Under a Can that says no, the same button with no menu behind it.
  if (refused) return <Button variant="secondary">{label}</Button>

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" className={cn(active && ACTIVE_FILTER)} />}>
        {label}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        <DropdownMenuRadioGroup value={value} onValueChange={onChoose}>
          {choices.map((choice) => (
            <DropdownMenuRadioItem key={choice.value} value={choice.value}>
              {sentenceCase(choice.label)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
