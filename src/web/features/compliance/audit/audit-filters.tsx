import { CalendarDays } from 'lucide-react'
import { AuditAction, type AuditEntry } from '@/contract'
import { ChoiceMenu } from '@/web/components/choice-menu'
import { SearchInput } from '@/web/components/search-input'
import { rangeOf } from '@/web/lib/paging'
import { AuditWithin, DEFAULT_WITHIN, PAGE_SIZE, type AuditSearch } from './audit-search'

const ALL = 'all'
const ANYONE = 'anyone'

const ACTION_CHOICES = [
  { value: ALL, label: 'all' },
  ...AuditAction.options.map((action) => ({ value: action, label: action })),
]

const WITHIN_LABEL: Record<AuditWithin, string> = { '7': 'last 7 days', '30': 'last 30 days', all: 'all time' }

const WITHIN_CHOICES = AuditWithin.options.map((within) => ({ value: within, label: WITHIN_LABEL[within] }))

/** Everyone who has acted in the log, by name. */
const whoChoices = (entries: AuditEntry[]) => [
  { value: ANYONE, label: 'anyone' },
  ...[...new Set(entries.map((entry) => entry.by))].sort().map((name) => ({ value: name, label: name })),
]

interface AuditFiltersProps {
  search: AuditSearch
  /** The whole log, which names who can be chosen. */
  entries: AuditEntry[]
  page: number
  /** How many entries the filters leave; missing while the log loads. */
  total: number | undefined
  onFilter: (change: AuditSearch) => void
}

/** The log's search and filters, and how much of it they leave. */
export function AuditFilters({ search, entries, page, total, onFilter }: AuditFiltersProps) {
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
        choices={whoChoices(entries)}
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
        {total === 0 && 'No entries'}
        {total !== undefined && total > 0 && `${rangeOf(page, total, PAGE_SIZE)} entries`}
      </span>
    </div>
  )
}
