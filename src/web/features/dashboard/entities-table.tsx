import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Building2, ChevronDown, ClipboardList, CornerDownRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Entity } from '@/contract'
import { isApplication } from '@/domain/onboarding/applications'
import { childrenOf, entitiesQuery, entityLink, onboardingPercent } from '@/web/api/entities'
import { RoleBadge, StatusBadge } from '@/web/components/badges'
import { PanelEmpty } from '@/web/components/panel-empty'
import { NewEntityButton } from '@/web/features/onboarding'
import { formatDate, plural } from '@/web/lib/format'
import { useToggle } from '@/web/lib/use-toggle'
import { cn } from '@/web/lib/utils'
import { matches, type EntityFilter } from './filters'

const COLUMNS = ['Name', 'Type', 'Status', 'Onboarding', 'Role', 'Updated']
/** Every column and the name's 160px need 760px; a narrower card lets Role, the least read, go first. */
export const ROLE_HIDDEN = '@max-[760px]:hidden'

export function TableHead() {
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

type ParentRowsProps = {
  entity: Entity
  childAccounts: Entity[]
  isShown: (entity: Entity) => boolean
}

/** A top-level entity's row, then its child accounts' rows while expanded. */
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

type EntitiesTableProps = {
  /** The id of the heading that names the table. */
  labelledBy: string
  filter?: EntityFilter
}

export function EntitiesTable({ labelledBy, filter }: EntitiesTableProps) {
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
        <table aria-labelledby={labelledBy} className="entities-table">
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
