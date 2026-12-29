import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { Tag } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'

export type Option = { value: string; label: string }

interface ListMenuProps {
  label: string
  options: Option[]
  chosen: string[]
  onChoose: (chosen: string[]) => void
  /** Drawn before each option, e.g. an assignee's avatar. */
  mark?: (option: Option) => ReactNode
}

/** A filter that picks any of a list of values; the button counts how many are picked. */
export function ListMenu({ label, options, chosen, onChoose, mark }: ListMenuProps) {
  const toggle = (value: string, on: boolean) =>
    onChoose(on ? [...chosen, value] : chosen.filter((other) => other !== value))

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>
        {label}
        {chosen.length > 0 && <Tag>{chosen.length}</Tag>}
        <ChevronDown aria-hidden="true" className="size-3.5 text-ink-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        {options.map((option) => (
          <DropdownMenuCheckboxItem
            key={option.value}
            checked={chosen.includes(option.value)}
            onCheckedChange={(on) => toggle(option.value, on)}
          >
            {mark?.(option)}
            {option.label}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
