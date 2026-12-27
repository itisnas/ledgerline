import { CircleAlert } from 'lucide-react'
import { formatList } from '@/web/lib/format'
import { useId, type Ref } from 'react'
import type { ApplicationPerson } from '@/contract'
import { ownershipTotal, personName } from '@/domain/onboarding/people'
import { cn } from '@/web/lib/utils'

/**
 * The bar's colours, owner by owner: the board's two, then the account bands' others, so four owners never share one.
 */
const SEGMENT_COLOURS = ['bg-primary-text', 'bg-brass', 'bg-band-3', 'bg-band-4']

type Owner = { id: string; name: string; share: number }

const ownersOf = (people: readonly ApplicationPerson[]): Owner[] =>
  people.flatMap((person) =>
    person.ownership === undefined ? [] : [{ id: person.id, name: personName(person), share: person.ownership }],
  )

const sharesLine = (owners: Owner[]) => owners.map(({ name, share }) => `${name} ${share}%`).join(' · ')

/** "Kenji Mori 60% · Amara Kowalski 40%.", then who else to add, unless it's already over 100%. */
function captionOf(owners: Owner[], over: boolean) {
  const shares = owners.length > 0 ? `${sharesLine(owners)}.` : ''
  if (over) return shares

  return `${shares} Add anyone who owns or controls 25% or more.`.trim()
}

/** "Ownership adds up to 110%. Check Kenji Mori’s and Amara Kowalski’s shares, then save." */
function overWarning(owners: Owner[], total: number) {
  return `Ownership adds up to ${total}%. Check ${formatList(owners.map(({ name }) => `${name}’s`))} shares, then save.`
}

/** Each owner's share added to everyone's before them, e.g. 70, 110. */
function runningTotalsOf(owners: Owner[]) {
  const totals: number[] = []
  for (const { share } of owners) totals.push((totals.at(-1) ?? 0) + share)

  return totals
}

/**
 * One segment per owner, as wide as their share. Over 100%, the bar is scaled to fit and the shares past 100% turn red.
 */
function OwnershipBar({ owners, total }: { owners: Owner[]; total: number }) {
  const scale = Math.max(total, 100)
  const runningTotals = runningTotalsOf(owners)

  return (
    <div aria-hidden="true" className="flex h-1.5 gap-0.5">
      {owners.map(({ id, share }, i) => (
        <span
          key={id}
          style={{ width: `${(share / scale) * 100}%` }}
          className={cn(
            'h-1.5 first:rounded-s-full last:rounded-e-full',
            runningTotals[i] > 100 ? 'bg-danger' : SEGMENT_COLOURS[i % SEGMENT_COLOURS.length],
          )}
        />
      ))}
    </div>
  )
}

interface OwnershipCardProps {
  people: readonly ApplicationPerson[]
  /** The warning over 100%, which "Save and continue" moves focus to. */
  warningRef: Ref<HTMLParagraphElement>
}

/** How much of the business the owners declared, warning when it adds up to more than 100%. */
export function OwnershipCard({ people, warningRef }: OwnershipCardProps) {
  const titleId = useId()
  const owners = ownersOf(people)
  const total = ownershipTotal(people)
  const over = total > 100

  return (
    <section
      aria-labelledby={titleId}
      className={cn('card flex flex-col gap-2 p-4 shadow-none', over && 'border-danger')}
    >
      <div className="flex items-center justify-between">
        <h2 id={titleId} className="text-table font-medium">
          Ownership declared
        </h2>
        <span className={cn('text-table font-semibold tabular-nums', over && 'text-danger')}>{total}% of 100%</span>
      </div>
      <OwnershipBar owners={owners} total={total} />
      <p className="text-caption text-ink-muted">{captionOf(owners, over)}</p>
      {over && (
        <p
          ref={warningRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-2 text-table text-danger outline-none"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {overWarning(owners, total)}
        </p>
      )}
    </section>
  )
}
