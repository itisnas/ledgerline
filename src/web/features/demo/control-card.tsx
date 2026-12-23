import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'

type ControlCardProps = {
  icon: LucideIcon
  title: string
  action?: ReactNode
  /** Nothing below the heading when the action is all there is, e.g. Console. */
  children?: ReactNode
}

/** One group of Demo controls (canvas `.dsec`). */
export function ControlCard({ icon: Icon, title, action, children }: ControlCardProps) {
  const headingId = useId()

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2.5 rounded-[10px] border border-line bg-surface p-3"
    >
      <div className="flex items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary-text">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <h3 id={headingId} className="flex-1 text-table font-semibold">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  )
}
