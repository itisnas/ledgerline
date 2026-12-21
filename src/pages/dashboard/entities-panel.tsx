import { useQueryErrorResetBoundary, useSuspenseQuery } from '@tanstack/react-query'
import { Link, linkOptions, useNavigate } from '@tanstack/react-router'
import { Building2, ChevronDown, ClipboardList, CornerDownRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { entitiesQuery, isLive } from '@/api/entities'
import { APPLICATION_SECTIONS, type Entity } from '@/api/types'
import { RoleBadge, StatusBadge } from '@/components/badges'
import { Panel, PanelEmpty, Skeleton } from '@/components/panel'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const HEADING_ID = 'your-entities'
/** The canvas's column widths, so the skeleton and the table line up. */
const COLUMNS = [
  { label: 'Name', width: 'w-[29%]' },
  { label: 'Type', width: 'w-[13%]' },
  { label: 'Status', width: 'w-[20%]' },
  { label: 'Onboarding', width: 'w-[13%]' },
  { label: 'Role', width: 'w-[14%]' },
  { label: 'Updated', width: 'w-[11%]' },
]
/** Rows in the skeleton: as many as a fresh demo shows, so the usual first load doesn't shift. */
const SKELETON_ROWS = 13

/** A live entity opens its dashboard; an application opens its overview. */
function linkTo(entity: Entity) {
  if (isLive(entity)) return linkOptions({ to: '/e/$entityId', params: { entityId: entity.id } })
  return linkOptions({ to: '/onboarding/$appId', params: { appId: entity.id } })
}

export function EntitiesPanel() {
  const { reset } = useQueryErrorResetBoundary()
  return (
    <Panel
      labelledBy={HEADING_ID}
      header={<EntitiesHeader />}
      skeleton={<EntitiesSkeleton />}
      what="your entities"
      onRetry={reset}
    >
      <EntitiesTable />
    </Panel>
  )
}

function EntitiesHeader() {
  return (
    <div className="flex min-h-[52px] shrink-0 items-center border-b border-line px-4">
      <h2 id={HEADING_ID} className="text-section font-semibold">
        Your entities
      </h2>
    </div>
  )
}

function TableHead() {
  return (
    <thead>
      <tr>
        {COLUMNS.map((column) => (
          <th key={column.label} scope="col" className={cn('entities-head', column.width)}>
            {column.label}
          </th>
        ))}
      </tr>
    </thead>
  )
}

function EntitiesTable() {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  if (entities.length === 0) return <PanelEmpty title="No entities yet" />

  const topLevel = entities.filter((entity) => !entity.parentId)
  const childrenOf = (parent: Entity) => entities.filter((entity) => entity.parentId === parent.id)

  return (
    <table aria-labelledby={HEADING_ID} className="entities-table">
      <TableHead />
      <tbody>
        {topLevel.map((entity) => (
          <ParentRows key={entity.id} entity={entity} childAccounts={childrenOf(entity)} />
        ))}
      </tbody>
    </table>
  )
}

/** A top-level entity's row, then its child accounts' rows while expanded. */
function ParentRows({ entity, childAccounts }: { entity: Entity; childAccounts: Entity[] }) {
  const [expanded, setExpanded] = useState(true)
  const name = (
    <ParentName entity={entity} childCount={childAccounts.length} expanded={expanded} onToggle={() => setExpanded(!expanded)} />
  )
  return (
    <>
      <EntityRow entity={entity} name={name} />
      {expanded && childAccounts.map((child) => <EntityRow key={child.id} entity={child} name={<ChildName entity={child} />} />)}
    </>
  )
}

function EntityRow({ entity, name }: { entity: Entity; name: ReactNode }) {
  const navigate = useNavigate()
  return (
    <tr onClick={() => void navigate(linkTo(entity))} className={cn('entities-row', entity.parentId && 'bg-subrow')}>
      <th scope="row" className={cn('entities-name', entity.status === 'Inactive' && 'text-ink-muted')}>
        {name}
      </th>
      <td className="text-ink-muted">{entity.type}</td>
      <td>
        <StatusBadge status={entity.status} />
      </td>
      <td>
        <Progress entity={entity} />
      </td>
      <td>
        <RoleBadge role={entity.role} />
      </td>
      <td className="text-ink-muted tabular-nums">{formatDate(entity.updatedAt)}</td>
    </tr>
  )
}

function NameLink({ entity }: { entity: Entity }) {
  // The whole row is clickable; the link is how a keyboard opens it.
  return (
    <Link {...linkTo(entity)} onClick={(event) => event.stopPropagation()} className="hover:underline">
      {entity.name}
    </Link>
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
  const Icon = isLive(entity) ? Building2 : ClipboardList
  return (
    <span className="flex items-center gap-2.5">
      {childCount > 0 ? <ExpandToggle name={entity.name} expanded={expanded} onToggle={onToggle} /> : <span className="w-3.5" />}
      <Icon aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
      <span className="flex flex-col leading-4">
        <NameLink entity={entity} />
        {childCount > 0 && <span className="text-caption font-normal text-ink-muted">({childCount} child account{childCount > 1 && 's'})</span>}
      </span>
    </span>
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

function ChildName({ entity }: { entity: Entity }) {
  return (
    <span className="flex items-center gap-2 ps-6">
      <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
      <NameLink entity={entity} />
    </span>
  )
}

function Progress({ entity }: { entity: Entity }) {
  if (entity.sectionsComplete === undefined) return <span className="text-ink-muted">—</span>
  const percent = Math.round((entity.sectionsComplete / APPLICATION_SECTIONS) * 100)
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className="h-1 w-12 overflow-hidden rounded-full bg-neutral-bg">
        <span className="block h-full rounded-full bg-primary-text" style={{ width: `${percent}%` }} />
      </span>
      <span className="text-caption tabular-nums">{percent}%</span>
    </span>
  )
}

function EntitiesSkeleton() {
  return (
    <table aria-hidden="true" className="entities-table">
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
              <Skeleton className="h-[22px] w-16 rounded-full" />
            </td>
            <td>
              <Skeleton className="h-3.5 w-6" />
            </td>
            <td>
              <Skeleton className="h-[22px] w-24 rounded-full" />
            </td>
            <td>
              <Skeleton className="h-3.5 w-14" />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
