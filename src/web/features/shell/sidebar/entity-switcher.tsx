import { Link } from '@tanstack/react-router'
import { LayoutGrid, Plus, Search } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Input } from '@/web/components/input'
import { Popover, PopoverContent } from '@/web/components/popover'
import { useStartApplication } from '@/web/features/onboarding'
import { useToggle } from '@/web/lib/use-toggle'
import { SwitcherEntities } from './switcher-list'

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
}

function SearchBox({ value, onChange }: SearchBoxProps) {
  return (
    <div className="relative mb-1">
      <Search aria-hidden="true" className="pointer-events-none absolute inset-s-2.5 top-2 size-4 text-ink-muted" />
      <Input
        type="search"
        aria-label="Search entities"
        placeholder="Search entities"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-8 ps-8"
      />
    </div>
  )
}

function NewEntity({ onStarted }: { onStarted: () => void }) {
  const start = useStartApplication(onStarted)

  return (
    <button
      type="button"
      onClick={() => start.mutate()}
      disabled={start.isPending}
      aria-busy={start.isPending || undefined}
      className="switcher-item w-full text-primary-text disabled:cursor-progress"
    >
      <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {start.isPending ? 'Starting…' : 'New entity'}
    </button>
  )
}

interface SwitcherProps {
  /** The trigger: a PopoverTrigger, perhaps inside a tooltip. */
  children: ReactNode
  side: 'bottom' | 'inline-end'
}

/** The sidebar's entity switcher: search, the user's entities in three groups, then "All entities" and "New entity". */
export function EntitySwitcher({ children, side }: SwitcherProps) {
  const [open, popover] = useToggle()
  const [query, setQuery] = useState('')

  return (
    <Popover open={open} onOpenChange={popover.set} onOpenChangeComplete={() => setQuery('')}>
      {children}
      <PopoverContent aria-label="Switch entity" side={side} align="start" className="w-85">
        <SearchBox value={query} onChange={setQuery} />
        <SwitcherEntities query={query.trim()} onChoose={popover.off} />
        <hr className="my-1.5 border-line" />
        <Link to="/" onClick={popover.off} className="switcher-item">
          <LayoutGrid aria-hidden="true" className="size-4 text-ink-muted" strokeWidth={1.75} />
          All entities
        </Link>
        <NewEntity onStarted={popover.off} />
      </PopoverContent>
    </Popover>
  )
}
