import { ChevronDown, type LucideIcon } from 'lucide-react'
import { Button } from '@/web/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'

export type Choice = { value: string; label: string }

type ChoiceMenuProps = {
  /** Before the choice on the button, e.g. "Action: all"; without one the button shows the choice alone. */
  name?: string
  icon?: LucideIcon
  value: string
  choices: Choice[]
  onChoose: (value: string) => void
}

const sentenceCase = (label: string) => label.charAt(0).toUpperCase() + label.slice(1)

/** A filter that picks one of its choices, the button saying which (canvas CmpQueue's Submitted, CmpAudit's). */
export function ChoiceMenu({ name, icon: Icon, value, choices, onChoose }: ChoiceMenuProps) {
  const chosen = choices.find((choice) => choice.value === value)?.label ?? value

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>
        {Icon && <Icon aria-hidden="true" className="size-3.5 text-ink-muted" />}
        {name ? `${name}: ${chosen}` : sentenceCase(chosen)}
        {!Icon && <ChevronDown aria-hidden="true" className="size-3.5 text-ink-muted" />}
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
