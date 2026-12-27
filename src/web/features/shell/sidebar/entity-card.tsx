import { ChevronsUpDown } from 'lucide-react'
import { StatusBadge } from '@/web/components/badges'
import { Skeleton } from '@/web/components/skeleton'
import { PopoverTrigger } from '@/web/components/popover'
import { cn } from '@/web/lib/utils'
import { EntitySwitcher } from './entity-switcher'
import { RailTip } from './rail-tip'

/**
 * The entity's initial on a tile; on the floating rail, the size of the buttons below it. Drawn in CSS: it is
 * decoration, so the card's label text is its words alone (WCAG 2.5.3).
 */
function EntityTile({ name, rail = false }: { name: string; rail?: boolean }) {
  return <span data-initial={name.charAt(0)} className={cn('entity-tile', rail ? 'size-9.5' : 'size-8')} />
}

export type Card = {
  name: string
  caption: string
  /** Its banking is a preview: tagged so, and its screens locked. */
  preview?: boolean
}

/** What the card shows: the entity's tile, name and caption. */
function CardFace({ name, caption, preview }: Card) {
  return (
    <>
      <EntityTile name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-table font-semibold">{name}</span>
          {preview && (
            <>
              {' '}
              <StatusBadge status="Preview" className="h-4.5 px-1.75 text-[11px]" />
            </>
          )}
        </span>
        {/* Draws nothing in a flex column, but keeps the lines two words in the card's visible text (Label in Name). */}{' '}
        <span className="min-h-4 text-caption text-ink-muted">{caption}</span>
      </span>
      <ChevronsUpDown aria-hidden="true" className="size-4 text-ink-muted" />
    </>
  )
}

function SwitcherCard(face: Card) {
  const words = [face.name, face.preview && 'Preview', face.caption, 'switch entity'].filter(Boolean)
  const card = (
    <button type="button" aria-label={words.join(', ')} className="entity-card text-start hover:bg-paper">
      <CardFace {...face} />
    </button>
  )

  return (
    <EntitySwitcher side="bottom">
      <PopoverTrigger render={card} />
    </EntitySwitcher>
  )
}

function RailCard({ name }: { name: string }) {
  return (
    <EntitySwitcher side="inline-end">
      <RailTip rail label={name}>
        <PopoverTrigger
          render={
            <button type="button" aria-label={`${name}, switch entity`} className="mt-1 rounded-lg">
              <EntityTile name={name} rail />
            </button>
          }
        />
      </RailTip>
    </EntitySwitcher>
  )
}

/**
 * The card's skeleton while the entity's name loads: the same box and line heights, so nothing moves when it arrives.
 */
function CardPlaceholder({ rail }: { rail: boolean }) {
  if (rail) return <Skeleton className="mt-1 size-9.5 rounded-lg" />

  return (
    <span aria-hidden="true" className="entity-card">
      <Skeleton className="size-8 shrink-0 rounded-lg" />
      <span className="flex flex-1 flex-col gap-px">
        <span className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-24" />
        </span>
        <span className="flex h-4 items-center">
          <Skeleton className="h-3 w-16" />
        </span>
      </span>
    </span>
  )
}

/**
 * The card as it looks, with nothing to open: the shell it's in is about to be replaced, and an open switcher with it.
 */
function StillCard({ rail, card }: { rail: boolean; card: Card }) {
  if (rail) {
    return (
      <span aria-hidden="true" className="mt-1">
        <EntityTile name={card.name} rail />
      </span>
    )
  }

  return (
    <span aria-hidden="true" className="entity-card">
      <CardFace {...card} />
    </span>
  )
}

interface EntityCardProps {
  rail: boolean
  card?: Card
  still?: boolean
}

export function EntityCard({ rail, card, still }: EntityCardProps) {
  if (!card) return <CardPlaceholder rail={rail} />
  if (still) return <StillCard rail={rail} card={card} />
  if (rail) return <RailCard name={card.name} />

  return <SwitcherCard {...card} />
}
