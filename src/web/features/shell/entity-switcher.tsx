import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Check, CornerDownRight, LayoutGrid, Plus, Search } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import type { Entity, EntityStatus } from '@/contract'
import { entitiesQuery, entityLink, onboardingPercent, summaryQuery } from '@/web/api/entities'
import { itemsAwaiting } from '@/domain/banking/approvals'
import { CountBadge, RoleBadge, StatusBadge } from '@/web/components/badges'
import { Input } from '@/web/components/input'
import { Popover, PopoverContent } from '@/web/components/popover'
import { plural } from '@/web/lib/format'
import { useStartApplication } from '@/web/features/onboarding'
import { cn } from '@/web/lib/utils'
import { useToggle } from '@/web/lib/use-toggle'

type Group = 'Live' | 'In onboarding' | 'Inactive'

const GROUPS: Group[] = ['Live', 'In onboarding', 'Inactive']

const GROUP_OF: Record<EntityStatus, Group> = {
  Active: 'Live',
  Draft: 'In onboarding',
  Submitted: 'In onboarding',
  'In review': 'In onboarding',
  'More information needed': 'In onboarding',
  Approved: 'In onboarding',
  Inactive: 'Inactive',
  Rejected: 'Inactive',
}

/** Rows go in this order, as on the board: closed entities before rejected applications. */
const STATUS_ORDER: EntityStatus[] = [
  'Active',
  'Approved',
  'In review',
  'More information needed',
  'Draft',
  'Inactive',
  'Rejected',
]

const byStatus = (a: Entity, b: Entity) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)

const TILE: Record<Group, string> = {
  Live: 'bg-primary-tint text-primary-text',
  'In onboarding': 'bg-brass-tint text-warning',
  Inactive: 'bg-neutral-bg text-neutral',
}

type SwitcherProps = {
  /** The trigger: a PopoverTrigger, perhaps inside a tooltip. */
  children: ReactNode
  side: 'bottom' | 'inline-end'
}

type SearchBoxProps = { value: string; onChange: (value: string) => void }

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

/** Each parent followed by its sub-accounts, so they can be indented under it. */
function childrenUnderParents(entities: Entity[]) {
  const parents = entities.filter((entity) => !entity.parentId)

  return parents.flatMap((parent) => [parent, ...entities.filter((entity) => entity.parentId === parent.id)])
}

const matches = (entity: Entity, query: string) => entity.name.toLowerCase().includes(query.toLowerCase())

function resultLine(count: number, query: string) {
  if (count === 0) return `No entities match “${query}”`

  return count === 1 ? '1 entity' : `${count} entities`
}

type GroupListProps = { group: Group; count: number; children: ReactNode }

function GroupList({ group, count, children }: GroupListProps) {
  const labelId = useId()

  return (
    <>
      <p className="menu-label px-2.5 pt-2 pb-1">
        <span id={labelId}>{group}</span> · {count}
      </p>
      <ul aria-labelledby={labelId}>{children}</ul>
    </>
  )
}

/** A sub-account's corner arrow, or the entity's initial in its group's tile. */
function Lead({ entity, group }: { entity: Entity; group: Group }) {
  if (entity.parentId)
    return <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />

  return (
    <span
      aria-hidden="true"
      className={cn('grid size-6 shrink-0 place-items-center rounded-md text-xs font-semibold', TILE[group])}
    >
      {entity.name.charAt(0)}
    </span>
  )
}

/** "Action required" while compliance waits on the user, a draft's progress, or the status as it is. */
function OnboardingBadge({ entity }: { entity: Entity }) {
  if (entity.status === 'More information needed') return <StatusBadge status="Action required" />
  if (entity.status === 'Draft') return <StatusBadge status="Draft" label={`Draft · ${onboardingPercent(entity)}%`} />

  return <StatusBadge status={entity.status} />
}

function Approvals({ count }: { count: number }) {
  return (
    <>
      <span aria-hidden="true">
        <CountBadge count={count} />
      </span>
      <span className="sr-only">{count} waiting for your approval</span>
    </>
  )
}

/** A live entity's row end: what waits for the user's approval there, their role, and a check on the current one. */
function LiveTrailing({ entity }: { entity: Entity }) {
  const { data: summary } = useQuery(summaryQuery(entity.id))
  const approvals = summary ? itemsAwaiting(summary.awaitingApproval) : 0

  return (
    <>
      {approvals > 0 && <Approvals count={approvals} />}
      <RoleBadge role={entity.role} />
      <Check
        aria-hidden="true"
        className="hidden size-3.5 shrink-0 text-primary-text group-aria-[current=page]:block"
      />
    </>
  )
}

/** The row's end: the role for live entities, the status otherwise. */
function Trailing({ entity, group }: { entity: Entity; group: Group }) {
  if (group === 'In onboarding') return <OnboardingBadge entity={entity} />
  if (group === 'Inactive') return <StatusBadge status={entity.status} />

  return <LiveTrailing entity={entity} />
}

type EntityLinkProps = { entity: Entity; group: Group; childCount: number; onChoose: () => void }

function EntityLink({ entity, group, childCount, onChoose }: EntityLinkProps) {
  return (
    <Link
      {...entityLink(entity)}
      onClick={onChoose}
      activeOptions={{ exact: true }}
      className={cn('switcher-item group', entity.parentId && 'ps-8.5')}
    >
      <Lead entity={entity} group={group} />
      <span className="flex flex-col">
        <span className={cn(!entity.parentId && 'font-medium', group === 'Inactive' && 'text-ink-muted')}>
          {entity.name}
        </span>
        {childCount > 0 && <span className="text-caption text-ink-muted">({plural(childCount, 'child account')})</span>}
      </span>
      <span className="flex-1" />
      <Trailing entity={entity} group={group} />
    </Link>
  )
}

type ListProps = { query: string; onChoose: () => void }

function Groups({ entities, query, onChoose }: ListProps & { entities: Entity[] }) {
  const found = entities.filter((entity) => matches(entity, query))
  // A parent stays in view when only its sub-account matches, so the sub-account isn't indented under nothing.
  const shown = childrenUnderParents(entities)
    .filter((entity) => found.includes(entity) || found.some((child) => child.parentId === entity.id))
    .sort(byStatus)
  const childCount = (parent: Entity) => entities.filter((entity) => entity.parentId === parent.id).length

  return (
    <div>
      {GROUPS.map((group) => {
        const inGroup = shown.filter((entity) => GROUP_OF[entity.status] === group)
        if (inGroup.length === 0) return null

        return (
          <GroupList key={group} group={group} count={inGroup.length}>
            {inGroup.map((entity) => (
              <li key={entity.id}>
                <EntityLink entity={entity} group={group} childCount={childCount(entity)} onChoose={onChoose} />
              </li>
            ))}
          </GroupList>
        )
      })}
      <p role="status" className={cn('px-2.5 py-2 text-table text-ink-muted', found.length > 0 && 'sr-only')}>
        {query && resultLine(found.length, query)}
      </p>
    </div>
  )
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return (
    <p className="flex items-center justify-between px-2.5 py-2 text-table text-ink-muted">
      We couldn’t load your entities.
      <button type="button" onClick={onRetry} className="link">
        Try again
      </button>
    </p>
  )
}

function Entities({ query, onChoose }: ListProps) {
  const { data: entities, isError, refetch } = useQuery(entitiesQuery())
  if (isError) return <LoadError onRetry={() => void refetch()} />
  if (!entities)
    return (
      <p aria-busy="true" className="px-2.5 py-2 text-table text-ink-muted">
        Loading entities…
      </p>
    )

  return <Groups entities={entities} query={query} onChoose={onChoose} />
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

/** The sidebar's entity switcher: search, the user's entities in three groups, then "All entities" and "New entity". */
export function EntitySwitcher({ children, side }: SwitcherProps) {
  const [open, popover] = useToggle()
  const [query, setQuery] = useState('')

  return (
    <Popover open={open} onOpenChange={popover.set} onOpenChangeComplete={() => setQuery('')}>
      {children}
      <PopoverContent aria-label="Switch entity" side={side} align="start" className="w-85">
        <SearchBox value={query} onChange={setQuery} />
        <Entities query={query.trim()} onChoose={popover.off} />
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
