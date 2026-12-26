import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Building2, ChevronDown, ClipboardList, CornerDownRight, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { childrenOf, entitiesQuery, entityLink, onboardingPercent } from '@/web/api/entities'
import { isApplication } from '@/domain/onboarding/applications'
import type { Entity } from '@/contract'
import { RoleBadge, StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { IconTip } from '@/web/components/icon-tip'
import { NewEntityButton } from '@/web/features/onboarding'
import { Panel, PanelEmpty, Skeleton } from '@/web/components/panel'
import { formatDate, plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { matches, type EntityFilter } from './filters'
import { useToggle } from '@/web/lib/use-toggle'

const HEADING_ID = 'your-entities'
const COLUMNS = ['Name', 'Type', 'Status', 'Onboarding', 'Role', 'Updated']
/** Every column and the name's 160px need 760px; a narrower card lets Role, the least read, go first. */
const ROLE_HIDDEN = '@max-[760px]:hidden'
/** Rows in the skeleton: as many as a fresh demo shows, so the usual first load doesn't shift. */
const SKELETON_ROWS = 13

function EntitiesHeader() {
  return (
    <div className="flex min-h-13 shrink-0 items-center justify-between gap-3 border-b border-line px-4">
      <h2 id={HEADING_ID} className="text-section font-semibold">
        Your entities
      </h2>
      <div className="flex items-center gap-2">
        <NewEntityButton variant="secondary" />
        <IconTip label="New sub-accounts are coming soon.">
          <Button disabled focusableWhenDisabled>
            <Plus aria-hidden="true" className="size-4" />
            New sub-account
          </Button>
        </IconTip>
      </div>
    </div>
  )
}

function TableHead() {
  return (
    <thead>
      <tr>
        {COLUMNS.map((column) => (
          <th key={column} scope="col" className={cn('entities-head', column === 'Role' && ROLE_HIDDEN)}>
            {column}
          </th>
        ))}
      </tr>
    </thead>
  )
}

function Progress({ entity }: { entity: Entity }) {
  if (entity.sectionsComplete === undefined) return <span className="text-ink-muted">—</span>

  const percent = onboardingPercent(entity)

  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className="h-1 w-12 overflow-hidden rounded-full bg-neutral-bg">
        <span className="block h-full rounded-full bg-primary-text" style={{ width: `${percent}%` }} />
      </span>
      <span className="text-caption tabular-nums">{percent}%</span>
    </span>
  )
}

type EntityRowProps = {
  entity: Entity
  name: ReactNode
  /** False when a filter leaves it out: the row collapses but still sizes the columns. */
  shown: boolean
}

function EntityRow({ entity, name, shown }: EntityRowProps) {
  const navigate = useNavigate()

  return (
    <tr
      onClick={() => void navigate(entityLink(entity))}
      // Collapsed rows leave the accessibility tree in browsers; aria-hidden says so everywhere.
      aria-hidden={!shown || undefined}
      className={cn('entities-row', entity.parentId && 'bg-subrow', !shown && 'collapse')}
    >
      <th scope="row" className={cn('entities-name', entity.status === 'Inactive' && 'text-ink-muted')}>
        {name}
      </th>
      <td className="text-ink-muted">{entity.type ?? '—'}</td>
      <td>
        <StatusBadge status={entity.status} />
      </td>
      <td>
        <Progress entity={entity} />
      </td>
      <td className={ROLE_HIDDEN}>
        <RoleBadge role={entity.role} />
      </td>
      <td className="text-ink-muted tabular-nums">{formatDate(entity.updatedAt)}</td>
    </tr>
  )
}

function NameLink({ entity }: { entity: Entity }) {
  // The whole row is clickable; the link is how a keyboard opens it.
  return (
    <Link {...entityLink(entity)} onClick={(event) => event.stopPropagation()} className="truncate hover:underline">
      {entity.name}
    </Link>
  )
}

function ExpandToggle({ name, expanded, onToggle }: { name: string; expanded: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-label={`Child accounts of ${name}`}
      aria-expanded={expanded}
      onClick={(event) => {
        event.stopPropagation() // toggles the children without opening the row
        onToggle()
      }}
      className="grid size-3.5 place-items-center rounded-sm text-ink-muted hover:text-ink"
    >
      <ChevronDown aria-hidden="true" className={cn('size-3.5', !expanded && '-rotate-90')} />
    </button>
  )
}

type ParentNameProps = {
  entity: Entity
  /** How many child accounts sit under it; 0 for most. */
  childCount: number
  expanded: boolean
  onToggle: () => void
}

function ParentName({ entity, childCount, expanded, onToggle }: ParentNameProps) {
  const Icon = isApplication(entity) ? ClipboardList : Building2

  return (
    <span className="flex items-center gap-2.5">
      {childCount > 0 ? (
        <ExpandToggle name={entity.name} expanded={expanded} onToggle={onToggle} />
      ) : (
        <span className="w-3.5" />
      )}
      <Icon aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
      <span className="flex min-w-0 flex-col leading-4">
        <NameLink entity={entity} />
        {childCount > 0 && (
          <span className="truncate text-caption font-normal text-ink-muted">
            ({plural(childCount, 'child account')})
          </span>
        )}
      </span>
    </span>
  )
}

function ChildName({ entity }: { entity: Entity }) {
  return (
    <span className="flex items-center gap-2 ps-6">
      <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
      <NameLink entity={entity} />
    </span>
  )
}

/** A top-level entity's row, then its child accounts' rows while expanded. */
type ParentRowsProps = {
  entity: Entity
  childAccounts: Entity[]
  isShown: (entity: Entity) => boolean
}

function ParentRows({ entity, childAccounts, isShown }: ParentRowsProps) {
  const [expanded, rows] = useToggle(true)
  const name = (
    <ParentName entity={entity} childCount={childAccounts.length} expanded={expanded} onToggle={rows.toggle} />
  )

  return (
    <>
      <EntityRow entity={entity} name={name} shown={isShown(entity)} />
      {expanded &&
        childAccounts.map((child) => (
          <EntityRow key={child.id} entity={child} name={<ChildName entity={child} />} shown={isShown(child)} />
        ))}
    </>
  )
}

function EntitiesTable({ filter }: { filter?: EntityFilter }) {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  if (entities.length === 0) {
    return (
      <PanelEmpty title="No entities yet" action={<NewEntityButton variant="primary" />}>
        Entities you add will appear here.
      </PanelEmpty>
    )
  }

  // Every row stays in the table and a filter only collapses the others, so the columns, which
  // fit their content, keep their widths and nothing jumps sideways.
  const isShown = (entity: Entity) => !filter || matches(entity, filter)
  const shownCount = entities.filter(isShown).length
  const topLevel = entities.filter((entity) => !entity.parentId)
  const childrenOfParent = (parent: Entity) => childrenOf(entities, parent.id)

  return (
    <>
      <p role="status" className="sr-only">
        {filter && `Showing ${shownCount} of ${entities.length} entities`}
      </p>
      <div role="region" aria-label="Your entities table" tabIndex={0} className="scroll-region entities-scroll">
        <table aria-labelledby={HEADING_ID} className="entities-table">
          <TableHead />
          <tbody>
            {topLevel.map((entity) => (
              <ParentRows key={entity.id} entity={entity} childAccounts={childrenOfParent(entity)} isShown={isShown} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function EntitiesSkeleton() {
  return (
    <div aria-hidden="true" className="scroll-region entities-scroll">
      <table className="entities-table">
        <TableHead />
        <tbody>
          {Array.from({ length: SKELETON_ROWS }, (_, i) => (
            <tr key={i} className="entities-row">
              <th className="entities-name">
                <span className="flex items-center gap-2.5 ps-6">
                  <Skeleton className="size-4" />
                  <Skeleton className="h-3.5 w-28" />
                </span>
              </th>
              <td>
                <Skeleton className="h-3.5 w-16" />
              </td>
              <td>
                <Skeleton className="h-5.5 w-16 rounded-full" />
              </td>
              <td>
                <Skeleton className="h-3.5 w-6" />
              </td>
              <td className={ROLE_HIDDEN}>
                <Skeleton className="h-5.5 w-24 rounded-full" />
              </td>
              <td>
                <Skeleton className="h-3.5 w-14" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The table, narrowed to the pressed stat card's entities when `filter` is set. */
export function EntitiesPanel({ filter }: { filter?: EntityFilter }) {
  const { reset } = useQueryErrorResetBoundary()

  return (
    <Panel
      labelledBy={HEADING_ID}
      header={<EntitiesHeader />}
      skeleton={<EntitiesSkeleton />}
      what="your entities"
      onRetry={reset}
    >
      <EntitiesTable filter={filter} />
    </Panel>
  )
}
