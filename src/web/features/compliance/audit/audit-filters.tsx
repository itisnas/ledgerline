import { CalendarDays } from 'lucide-react'
import { AuditAction, type Person } from '@/contract'
import { AUDIT_ACTION_LABEL } from './audit-action'
import { ChoiceMenu } from '@/web/components/choice-menu'
import { SearchInput } from '@/web/components/search-input'
import { AuditWithin, DEFAULT_WITHIN, type AuditSearch } from './audit-search'

const ALL = 'all'
const ANYONE = 'anyone'

const ACTION_CHOICES = [
  { value: ALL, label: 'all' },
  ...AuditAction.options.map((action) => ({ value: action, label: AUDIT_ACTION_LABEL[action] })),
]

const WITHIN_LABEL: Record<AuditWithin, string> = { '7': 'last 7 days', '30': 'last 30 days', all: 'all time' }

const WITHIN_CHOICES = AuditWithin.options.map((within) => ({ value: within, label: WITHIN_LABEL[within] }))

/** Someone chosen reads as "…" until their name is here. */
const whoChoices = (people: Person[], chosen: string | undefined) => [
  { value: ANYONE, label: 'anyone' },
  ...people.map(({ id, name }) => ({ value: id, label: name })),
  ...(chosen && !people.length ? [{ value: chosen, label: '…' }] : []),
]

interface AuditFiltersProps {
  search: AuditSearch
  /** Everyone in the log, who can be chosen. */
  people: Person[]
  /** Which entries show, of how many; empty until the log is here. */
  shown: string
  onFilter: (change: AuditSearch) => void
}

/** The log's search and filters, and how much of it they leave. */
export function AuditFilters({ search, people, shown, onFilter }: AuditFiltersProps) {
  return (
    <div role="group" aria-label="Filters" className="flex flex-wrap items-center gap-2">
      <SearchInput
        aria-label="Search by application or detail"
        placeholder="Search by application or detail"
        className="w-70"
        value={search.q ?? ''}
        onChange={(event) => onFilter({ q: event.target.value || undefined })}
      />
      <ChoiceMenu
        name="Action"
        value={search.action ?? ALL}
        choices={ACTION_CHOICES}
        onChoose={(action) => onFilter({ action: AuditAction.safeParse(action).data })}
      />
      <ChoiceMenu
        name="Who"
        value={search.who ?? ANYONE}
        choices={whoChoices(people, search.who)}
        onChoose={(who) => onFilter({ who: who === ANYONE ? undefined : who })}
      />
      <ChoiceMenu
        icon={CalendarDays}
        value={search.within ?? DEFAULT_WITHIN}
        choices={WITHIN_CHOICES}
        onChoose={(within) => onFilter({ within: AuditWithin.parse(within) })}
      />
      {/* A fixed size, so the row stands the same way before the count arrives as after. */}
      <span role="status" className="ms-auto h-5 w-40 text-end text-table text-ink-muted">
        {shown}
      </span>
    </div>
  )
}
