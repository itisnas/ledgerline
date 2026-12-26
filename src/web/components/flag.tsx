import { cn } from '@/web/lib/utils'

/**
 * A country's or currency's flag, drawn in CSS (`flag-…` in src/web/styles/flags.css). Decorative: the name beside it says
 * which.
 */
export function Flag({ flag, className }: { flag: string | undefined; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-block size-4 shrink-0 rounded-full ring-1 ring-line', flag, className)}
    />
  )
}
