import { ArrowDown, CircleAlert, type LucideIcon } from 'lucide-react'
import { useId, type RefObject } from 'react'
import { ToneBadge } from '@/web/components/badges'
import { plural } from '@/web/lib/format'

type SummaryItem = {
  /** The id of the field to go to. */
  fieldId: string
  label: string
  message: string
  icon: LucideIcon
}

interface ErrorSummaryProps {
  items: SummaryItem[]
  ref: RefObject<HTMLElement | null>
}

function headingFor(count: number) {
  return count === 1
    ? '1 thing needs fixing before you can continue'
    : `${plural(count, 'thing')} need fixing before you can continue`
}

/**
 * Puts the cursor in the field, which also scrolls to it: the link's own jump only scrolls, and the router would take
 * the click.
 */
function goToField(event: React.MouseEvent, fieldId: string) {
  event.preventDefault()
  const field = document.getElementById(fieldId)
  const control = field?.matches('input, button, textarea')
    ? field
    : field?.querySelector<HTMLElement>('input, button, textarea')
  control?.focus()
}

function SummaryLink({ item }: { item: SummaryItem }) {
  const Icon = item.icon

  return (
    <a href={`#${item.fieldId}`} className="error-summary-row" onClick={(event) => goToField(event, item.fieldId)}>
      <span className="row-icon">
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="error-summary-field text-table font-semibold">{item.label}</span>
        <span className="text-table text-ink-muted">{item.message}</span>
      </span>
      <ArrowDown aria-hidden="true" className="size-4 text-ink-muted" />
    </a>
  )
}

/**
 * What to fix before moving on, each linked to its field (canvas Company details, errors).
 * It takes focus when it appears, so a keyboard or screen reader user lands on it.
 */
export function ErrorSummary({ items, ref }: ErrorSummaryProps) {
  const titleId = useId()
  if (items.length === 0) return null

  return (
    <section
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby={titleId}
      className="card overflow-hidden shadow-none outline-none"
    >
      <div className="flex items-start gap-3 p-4">
        <span className="icon-tile bg-danger-bg text-danger">
          <CircleAlert aria-hidden="true" className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={titleId} className="text-card-title font-semibold">
            {headingFor(items.length)}
          </h2>
          <span className="text-caption text-ink-muted">Select one to go to its field.</span>
        </div>
        <ToneBadge tone="danger">{items.length} to fix</ToneBadge>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.fieldId}>
            <SummaryLink item={item} />
          </li>
        ))}
      </ul>
    </section>
  )
}
