import type { LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'

/** What a control says when the backend refuses its change. */
export const CHANGE_FAILED = 'We couldn’t change that demo setting. Try again.'

interface ControlCardProps {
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
    <section aria-labelledby={headingId} className="inset-box flex flex-col gap-2.5 p-3">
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
