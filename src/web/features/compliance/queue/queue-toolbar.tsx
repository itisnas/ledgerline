import { CalendarDays } from 'lucide-react'
import type { ReactNode } from 'react'
import { Country, RiskRating, type QueueItem } from '@/contract'
import { RISK_RATING_LABEL } from '@/domain/compliance/labels'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { RiskMeter } from '@/web/components/badges'
import { Flag } from '@/web/components/flag'
import { ChoiceMenu } from '@/web/components/choice-menu'
import { SearchInput } from '@/web/components/search-input'
import { plural } from '@/web/lib/format'
import { ReviewerAvatar } from '../reviewer-avatar'
import { ListMenu, type Option } from './list-menu'
import { NOBODY, SubmittedWithin, type ListFilter, type QueueSearch } from './queue-search'
import { ENTITY_KIND_LABEL } from '@/web/lib/answer-labels'

const ANY_DATE = 'any'

const SUBMITTED_CHOICES = [
  { value: ANY_DATE, label: 'any date' },
  { value: '7', label: 'last 7 days' },
  { value: '30', label: 'last 30 days' },
]

/** An assignee's avatar as the table draws it; nobody is an empty dashed circle. */
function assigneeMark({ value, label }: Option, you: string) {
  if (value === NOBODY)
    return <span aria-hidden="true" className="size-6 shrink-0 rounded-full border border-dashed border-control" />

  return <ReviewerAvatar reviewer={{ id: value, name: label }} you={you} />
}

/** A country's flag, as the table draws it. */
function countryMark({ value }: Option) {
  const country = Country.safeParse(value)

  return country.success && <Flag flag={COUNTRIES[country.data].flag} />
}

/** A rating's meter, as its badge draws it. */
function riskMark({ value }: Option) {
  const risk = RiskRating.safeParse(value)

  return risk.success && <RiskMeter risk={risk.data} />
}

const byLabel = (a: Option, b: Option) => a.label.localeCompare(b.label)

/** Each code found in the queue, once, by its words. */
function optionsFound<Code extends string>(codes: (Code | undefined)[], labelOf: (code: Code) => string): Option[] {
  const known = new Set(codes.filter((code) => code !== undefined))

  return [...known].map((code) => ({ value: code, label: labelOf(code) })).sort(byLabel)
}

const entityKinds = (items: QueueItem[]) =>
  optionsFound(
    items.map((item) => item.kind),
    (kind) => ENTITY_KIND_LABEL[kind],
  )

const countries = (items: QueueItem[]) =>
  optionsFound(
    items.map((item) => item.country),
    (country) => COUNTRIES[country].name,
  )

/** Everyone who holds a case, by name, then nobody. */
function assignees(items: QueueItem[]): Option[] {
  const held = new Map(items.flatMap(({ reviewer }) => (reviewer ? [[reviewer.id, reviewer.name]] : [])))
  const people = [...held].map(([value, label]) => ({ value, label }))

  return [...people.sort(byLabel), { value: NOBODY, label: NOBODY }]
}

type ListFilterSpec = {
  key: ListFilter
  label: string
  options: (items: QueueItem[]) => Option[]
  /** What it draws before each option, so a choice reads as it does in the table. */
  mark?: (option: Option, you: string) => ReactNode
}

const LIST_FILTERS: ListFilterSpec[] = [
  { key: 'type', label: 'Entity type', options: entityKinds },
  { key: 'country', label: 'Country', options: countries, mark: countryMark },
  {
    key: 'risk',
    label: 'Risk',
    options: () => RiskRating.options.map((rating) => ({ value: rating, label: RISK_RATING_LABEL[rating] })),
    mark: riskMark,
  },
  {
    key: 'assignee',
    label: 'Assignee',
    options: assignees,
    mark: assigneeMark,
  },
]

interface ToolbarProps {
  items: QueueItem[]
  search: QueueSearch
  onSearch: (search: QueueSearch) => void
  /** How many cases the tab shows after the filters; unknown until the queue loads. */
  shown: number | undefined
  /** The signed-in reviewer's id, whose avatar is in primary. */
  you: string
}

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
      <ChoiceMenu
        name="Submitted"
        icon={CalendarDays}
        value={search.submitted ?? ANY_DATE}
        choices={SUBMITTED_CHOICES}
        // "Any date" is no window at all.
        onChoose={(chosen) => onSearch({ ...search, submitted: SubmittedWithin.safeParse(chosen).data })}
      />
      {/* A fixed size, so the row wraps and stands the same way before the count arrives as after. */}
      <span role="status" className="ms-auto h-5 w-32 text-end text-table text-ink-muted">
        {shown !== undefined && plural(shown, 'application')}
      </span>
    </div>
  )
}
