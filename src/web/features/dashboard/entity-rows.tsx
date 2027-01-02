import { useNavigate } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { ENTITY_STATUS, type Entity, type SubAccountRequest } from '@/contract'
import { entityLink, onboardingPercent } from '@/web/api/entities'
import { RoleBadge, StatusBadge } from '@/web/components/badges'
import { ENTITY_TYPE_LABEL } from '@/web/lib/answer-labels'
import { formatDate } from '@/web/lib/format'
import { STATUS_LABEL } from '@/web/lib/status'
import { useToggle } from '@/web/lib/use-toggle'
import { cn } from '@/web/lib/utils'
import { ChildName, NameLink, ParentName } from './entity-names'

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

interface EntityRowProps {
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
      <th scope="row" className={cn('entities-name', entity.status === ENTITY_STATUS.inactive && 'text-ink-muted')}>
        {name}
      </th>
      <td className="text-ink-muted">{entity.type ? ENTITY_TYPE_LABEL[entity.type] : '—'}</td>
      <td>
        <StatusBadge status={STATUS_LABEL[entity.status]} />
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

/**
 * A sub-account asked for: not an entity until compliance approves it, so its row opens nothing. A rejected one has
 * the reason in full on a row of its own, as no column could hold it.
 */
function RequestRow({ request, shown }: { request: SubAccountRequest; shown: boolean }) {
  const { name, status, requestedAt, rejectionReason } = request
  const rowClass = cn('entities-row cursor-default bg-subrow hover:bg-subrow', !shown && 'collapse')

  return (
    <>
      <tr aria-hidden={!shown || undefined} className={cn(rowClass, rejectionReason && '[&>*]:border-b-0')}>
        <th scope="row" className="entities-name">
          <ChildName>
            <span className="truncate">{name}</span>
          </ChildName>
        </th>
        <td className="text-ink-muted">Sub-account</td>
        <td>
          <StatusBadge status={STATUS_LABEL[status]} />
        </td>
        <td className="text-ink-muted">—</td>
        <td className={cn('text-ink-muted', ROLE_HIDDEN)}>—</td>
        <td className="text-ink-muted tabular-nums">{formatDate(requestedAt)}</td>
      </tr>
      {rejectionReason && (
        <tr aria-hidden={!shown || undefined} className={rowClass}>
          <td colSpan={COLUMNS.length} className="request-reason">
            Compliance’s reason<span className="sr-only"> for {name}</span>: {rejectionReason}
          </td>
        </tr>
      )}
    </>
  )
}

interface ParentRowsProps {
  entity: Entity
  childAccounts: Entity[]
  requests: SubAccountRequest[]
  isShown: (entity: Entity) => boolean
  /** False under any filter: each stat card counts entities, which a request isn't yet. */
  requestsShown: boolean
}

/** A top-level entity's row, then its child accounts' and requested ones' rows while expanded. */
export function ParentRows({ entity, childAccounts, requests, isShown, requestsShown }: ParentRowsProps) {
  const [expanded, rows] = useToggle(true)
  const name = (
    <ParentName
      entity={entity}
      childCount={childAccounts.length}
      expandable={childAccounts.length + requests.length > 0}
      expanded={expanded}
      onToggle={rows.toggle}
    />
  )

  return (
    <>
      <EntityRow entity={entity} name={name} shown={isShown(entity)} />
      {expanded &&
        childAccounts.map((child) => (
          <EntityRow
            key={child.id}
            entity={child}
            name={
              <ChildName>
                <NameLink entity={child} />
              </ChildName>
            }
            shown={isShown(child)}
          />
        ))}
      {expanded && requests.map((request) => <RequestRow key={request.id} request={request} shown={requestsShown} />)}
    </>
  )
}
