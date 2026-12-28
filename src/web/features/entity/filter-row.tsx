import { useRef, type ReactNode } from 'react'
import { Button } from '@/web/components/button'
import { ChoiceMenu } from '@/web/components/choice-menu'
import { ALL } from './filter-choices'

interface FilterMenuProps {
  /** Before the choice once there is one, e.g. "Type: Fee". */
  name: string
  value: string | undefined
  choices: { value: string; label: string }[]
  onChoose: (value: string) => void
}

/** A menu that says it lets everything through, or, tinted, the one thing it keeps. */
export function FilterMenu({ name, value, choices, onChoose }: FilterMenuProps) {
  return (
    <ChoiceMenu
      name={value && name}
      value={value ?? ALL}
      choices={choices}
      active={value !== undefined}
      onChoose={onChoose}
    />
  )
}

interface FilterRowProps {
  /** What the button that clears them says. */
  clearLabel: string
  /** Whether any is in use, so there is something to clear. */
  filtered: boolean
  onClear: () => void
  children: ReactNode
}

/** A table's search and filters in one row, with a way to clear them once any is in use. */
export function FilterRow({ clearLabel, filtered, onClear, children }: FilterRowProps) {
  const groupRef = useRef<HTMLDivElement>(null)

  /** The button goes once pressed, so focus moves to the filters it cleared. */
  function clear() {
    onClear()
    groupRef.current?.focus()
  }

  return (
    <div
      ref={groupRef}
      role="group"
      aria-label="Filters"
      tabIndex={-1}
      className="flex flex-wrap items-center gap-2 outline-none"
    >
      {children}
      {filtered && (
        <Button variant="tertiary" onClick={clear}>
          {clearLabel}
        </Button>
      )}
    </div>
  )
}
