import { Link } from '@tanstack/react-router'
import { Building2, ChevronDown, ClipboardList, CornerDownRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Entity } from '@/contract'
import { isApplication } from '@/domain/onboarding/applications'
import { entityLink } from '@/web/api/entities'
import { plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'

export function NameLink({ entity }: { entity: Entity }) {
  // The whole row is clickable; the link is how a keyboard opens it.
  return (
    <Link {...entityLink(entity)} onClick={(event) => event.stopPropagation()} className="truncate hover:underline">
      {entity.name}
    </Link>
  )
}

interface ExpandToggleProps {
  name: string
  expanded: boolean
  onToggle: () => void
}

function ExpandToggle({ name, expanded, onToggle }: ExpandToggleProps) {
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

interface ParentNameProps {
  entity: Entity
  /** How many child accounts sit under it; 0 for most. */
  childCount: number
  /** Whether any rows sit under it: child accounts, or ones asked for. */
  expandable: boolean
  expanded: boolean
  onToggle: () => void
}

export function ParentName({ entity, childCount, expandable, expanded, onToggle }: ParentNameProps) {
  const Icon = isApplication(entity) ? ClipboardList : Building2

  return (
    <span className="flex items-center gap-2.5">
      {expandable ? (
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

export function ChildName({ children }: { children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 ps-6">
      <CornerDownRight aria-hidden="true" className="size-3.5 shrink-0 text-ink-muted" strokeWidth={1.75} />
      {children}
    </span>
  )
}
