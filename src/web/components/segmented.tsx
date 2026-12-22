import { cn } from '@/web/lib/utils'

/** A row of mutually exclusive options (canvas `.seg`). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  describedBy,
  className,
}: {
  label: string
  /** The ids of what describes the choice, e.g. its error. */
  describedBy?: string
  value: T | undefined
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} aria-describedby={describedBy} className={cn('inline-flex gap-0.5 rounded-[9px] bg-neutral-bg p-0.5', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="h-[26px] flex-1 rounded-[7px] px-2.5 text-[12.5px] font-medium whitespace-nowrap text-ink-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-[0_1px_2px_rgb(21_23_28/0.08)]"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
