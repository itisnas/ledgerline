import { CalendarDays, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import type { QueueItem } from '@/contract'
import { Country, RiskRating } from '@/contract'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { Flag } from '@/web/components/flag'
import { RiskMeter, Tag } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { SearchInput } from '@/web/components/search-input'
import { plural } from '@/web/lib/format'
import { ReviewerAvatar } from './reviewer-avatar'
import { NOBODY, SubmittedWithin, type ListFilter, type QueueSearch } from './queue-search'

type ToolbarProps = {
  items: QueueItem[]
  search: QueueSearch
  onSearch: (search: QueueSearch) => void
  /** How many cases the tab shows after the filters; unknown until the queue loads. */
  shown: number | undefined
  /** The signed-in reviewer, whose avatar is in primary. */
  you: string
}

type ListMenuProps = {
  label: string
  options: string[]
  chosen: string[]
  onChoose: (chosen: string[]) => void
  /** Drawn before each option, e.g. an assignee's avatar. */
  mark?: (option: string) => ReactNode
}

/** A filter that picks any of a list of values; the button counts how many are picked. */
function ListMenu({ label, options, chosen, onChoose, mark }: ListMenuProps) {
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

const ANY_DATE = 'any'

const SUBMITTED_LABEL: Record<SubmittedWithin | 'any', string> = {
  any: 'any date',
  '7': 'last 7 days',
  '30': 'last 30 days',
}

type SubmittedMenuProps = { value: SubmittedWithin | undefined; onChoose: (value: SubmittedWithin | undefined) => void }

function SubmittedMenu({ value, onChoose }: SubmittedMenuProps) {
  // "Any date" is no window at all.
  const choose = (chosen: string) => onChoose(SubmittedWithin.safeParse(chosen).data)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="secondary" />}>
        <CalendarDays aria-hidden="true" className="size-3.5 text-ink-muted" />
        Submitted: {SUBMITTED_LABEL[value ?? ANY_DATE]}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-48">
        <DropdownMenuRadioGroup value={value ?? ANY_DATE} onValueChange={choose}>
          {Object.entries(SUBMITTED_LABEL).map(([key, label]) => (
            <DropdownMenuRadioItem key={key} value={key}>
              {label.charAt(0).toUpperCase() + label.slice(1)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** An assignee's avatar as the table draws it; nobody is an empty dashed circle. */
function assigneeMark(option: string, you: string) {
  if (option === NOBODY)
    return <span aria-hidden="true" className="size-6 shrink-0 rounded-full border border-dashed border-control" />

  return <ReviewerAvatar reviewer={option} you={you} />
}

/** A country's flag, as the table draws it. */
function countryMark(option: string) {
  const country = Country.safeParse(option)

  return country.success && <Flag flag={COUNTRIES[country.data].flag} />
}

/** A rating's meter, as its badge draws it. */
function riskMark(option: string) {
  const risk = RiskRating.safeParse(option)

  return risk.success && <RiskMeter risk={risk.data} />
}

/** Each value found in the queue, sorted, once. */
const valuesOf = (items: QueueItem[], value: (item: QueueItem) => string | undefined) =>
  [...new Set(items.map(value).filter((found) => found !== undefined))].sort()

type ListFilterSpec = {
  key: ListFilter
  label: string
  options: (items: QueueItem[]) => string[]
  /** What it draws before each option, so a choice reads as it does in the table. */
  mark?: (option: string, you: string) => ReactNode
}

const LIST_FILTERS: ListFilterSpec[] = [
  { key: 'type', label: 'Entity type', options: (items) => valuesOf(items, (item) => item.kind) },
  { key: 'country', label: 'Country', options: (items) => valuesOf(items, (item) => item.country), mark: countryMark },
  { key: 'risk', label: 'Risk', options: () => RiskRating.options, mark: riskMark },
  {
    key: 'assignee',
    label: 'Assignee',
    options: (items) => [...valuesOf(items, (item) => item.reviewer), NOBODY],
    mark: assigneeMark,
  },
]

/** The queue's search, filters and the count they leave (canvas CmpQueue). */
export function QueueToolbar({ items, search, onSearch, shown, you }: ToolbarProps) {
  return (
    <div role="group" aria-label="Filters" className="-mt-2 flex flex-wrap items-center gap-2">
      <SearchInput
        aria-label="Search by name or application ID"
        placeholder="Search by name or application ID"
        className="w-70"
        value={search.q ?? ''}
        onChange={(event) => onSearch({ ...search, q: event.target.value || undefined })}
      />
      {LIST_FILTERS.map(({ key, label, options, mark }) => (
        <ListMenu
          key={key}
          label={label}
          options={options(items)}
          chosen={search[key] ?? []}
          onChoose={(chosen) => onSearch({ ...search, [key]: chosen.length ? chosen : undefined })}
          mark={mark && ((option) => mark(option, you))}
        />
      ))}
      <SubmittedMenu value={search.submitted} onChoose={(submitted) => onSearch({ ...search, submitted })} />
      {/* A fixed size, so the row wraps and stands the same way before the count arrives as after. */}
      <span role="status" className="ms-auto h-5 w-32 text-end text-table text-ink-muted">
        {shown !== undefined && plural(shown, 'application')}
      </span>
    </div>
  )
}
