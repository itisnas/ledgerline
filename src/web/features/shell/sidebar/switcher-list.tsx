import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Check, CornerDownRight } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { ENTITY_STATUS, type Entity } from '@/contract'
import { itemsAwaiting } from '@/domain/banking/approvals'
import { includesText } from '@/domain/includes-text'
import { awaitingOf, bankingLink, childrenOf, entitiesQuery, onboardingPercent } from '@/web/api/entities'
import { CountBadge, RoleBadge, StatusBadge } from '@/web/components/badges'
import { plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '@/web/lib/status'
import { byStatus, childrenUnderParents, GROUP_OF, GROUPS, resultLine, type Group } from './switcher-groups'

const TILE: Record<Group, string> = {
  Live: 'bg-primary-tint text-primary-text',
  'In onboarding': 'bg-brass-tint text-warning',
  Inactive: 'bg-neutral-bg text-neutral',
}

interface GroupListProps {
  group: Group
  count: number
  children: ReactNode
}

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
  if (entity.parentId) {
    return <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
  }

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
  if (entity.status === ENTITY_STATUS.more_information_needed) return <StatusBadge status="Action required" />
  if (entity.status === ENTITY_STATUS.draft)
    return <StatusBadge status="Draft" label={`Draft · ${onboardingPercent(entity)}%`} />

  return <StatusBadge status={STATUS_LABEL[entity.status]} />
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
  const approvals = itemsAwaiting(awaitingOf(entity))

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
  if (group === 'Inactive') return <StatusBadge status={STATUS_LABEL[entity.status]} />

  return <LiveTrailing entity={entity} />
}

interface EntityLinkProps {
  entity: Entity
  group: Group
  childCount: number
  onChoose: () => void
}

function EntityLink({ entity, group, childCount, onChoose }: EntityLinkProps) {
  return (
    <Link
      {...bankingLink(entity)}
      onClick={onChoose}
      activeOptions={{ exact: true, includeSearch: false }}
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

interface ListProps {
  query: string
  onChoose: () => void
}

interface GroupsProps extends ListProps {
  entities: Entity[]
}

function Groups({ entities, query, onChoose }: GroupsProps) {
  const found = entities.filter((entity) => includesText(entity.name, query))
  // A parent stays in view when only its sub-account matches, so the sub-account isn't indented under nothing.
  const shown = childrenUnderParents(entities)
    .filter((entity) => found.includes(entity) || found.some((child) => child.parentId === entity.id))
    .sort(byStatus)
  const childCount = (parent: Entity) => childrenOf(entities, parent.id).length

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

export function SwitcherEntities({ query, onChoose }: ListProps) {
  const { data: entities, isError, refetch } = useQuery(entitiesQuery())
  if (isError) return <LoadError onRetry={() => void refetch()} />
  if (!entities) {
    return (
      <p aria-busy="true" className="px-2.5 py-2 text-table text-ink-muted">
        Loading entities…
      </p>
    )
  }

  return <Groups entities={entities} query={query} onChoose={onChoose} />
}
