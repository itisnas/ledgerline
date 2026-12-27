import { cn } from '@/web/lib/utils'

interface SegmentedProps<T extends string> {
  label: string
  /** The ids of what describes the choice, e.g. its error. */
  describedBy?: string
  value: T | undefined
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

/** A row of mutually exclusive options (canvas `.seg`). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  describedBy,
  className,
}: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} aria-describedby={describedBy} className={cn('seg-track', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="seg-option"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
