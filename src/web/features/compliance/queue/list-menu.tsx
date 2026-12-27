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

interface ListMenuProps {
  label: string
  options: string[]
  chosen: string[]
  onChoose: (chosen: string[]) => void
  /** Drawn before each option, e.g. an assignee's avatar. */
  mark?: (option: string) => ReactNode
}

/** A filter that picks any of a list of values; the button counts how many are picked. */
export function ListMenu({ label, options, chosen, onChoose, mark }: ListMenuProps) {
  const toggle = (option: string, on: boolean) =>
    onChoose(on ? [...chosen, option] : chosen.filter((value) => value !== option))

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
            key={option}
            checked={chosen.includes(option)}
            onCheckedChange={(on) => toggle(option, on)}
          >
            {mark?.(option)}
            {option}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
