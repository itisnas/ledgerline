import type { LucideIcon } from 'lucide-react'
import { use, type ComponentProps } from 'react'
import { RadioGroup, RadioGroupItem } from '@/web/components/ui/radio-group'
import { cn } from '@/web/lib/utils'
import { ReadOnly } from './read-only'

/** shadcn's RadioGroup laid out as the canvas's radio cards, two to a row. Name it with aria-labelledby. */
export function RadioCards({ className, disabled, ...props }: ComponentProps<typeof RadioGroup>) {
  const readOnly = use(ReadOnly)

  return <RadioGroup className={cn('grid-cols-2 gap-3', className)} disabled={disabled || readOnly} {...props} />
}

/**
 * The canvas's radio: a ring with a dot while chosen, not shadcn's filled disc. Utilities, so they win over shadcn's
 * own. Dimmed by `data-disabled`, as the checkbox is.
 */
const DOT =
  'mt-0.5 border-control bg-surface data-disabled:opacity-50 focus-visible:ring-0 data-checked:border-primary data-checked:bg-surface dark:data-checked:bg-surface [&_[data-slot=radio-group-indicator]>span]:size-2 dark:[&_[data-slot=radio-group-indicator]>span]:size-2 [&_[data-slot=radio-group-indicator]>span]:bg-primary'

type RadioCardProps = {
  value: string
  title: string
  description: string
  /** Left out, the card is the compact one a list of choices uses (canvas `.rcard`, 13px). */
  icon?: LucideIcon
  disabled?: boolean
}

/** One option: the whole card is its label, tinted while chosen (canvas `.rcard`). */
export function RadioCard({ value, title, description, icon: Icon, disabled }: RadioCardProps) {
  return (
    <label className={cn('group/card radio-card', !Icon && 'radio-card-compact')}>
      <RadioGroupItem value={value} disabled={disabled} className={DOT} />
      <span className={cn('flex min-w-0 flex-1 flex-col', Icon && 'gap-1')}>
        <span className={Icon ? 'text-card-title font-semibold' : 'text-table font-medium'}>{title}</span>
        {/* Muted text falls under 4.5:1 on the chosen card's tint in a dark dialog. */}
        <span
          className={cn(
            'text-ink-muted group-has-data-checked/card:text-neutral',
            Icon ? 'text-table' : 'text-caption',
          )}
        >
          {description}
        </span>
      </span>
      {Icon && (
        <span aria-hidden="true" className="icon-tile bg-paper text-primary-text">
          <Icon className="size-4.5" strokeWidth={1.75} />
        </span>
      )}
    </label>
  )
}

/** One option in a plain list of choices (canvas `label.row` with `.radio`): the dot, then its label. */
export function RadioRow({ value, label }: { value: string; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-table has-data-disabled:cursor-not-allowed">
      <RadioGroupItem value={value} className={cn(DOT, 'mt-0')} />
      {label}
    </label>
  )
}
