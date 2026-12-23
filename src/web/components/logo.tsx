import { cn } from '@/web/lib/utils'

/**
 * The mark: one brass ledger line on a tile in the current text colour. One shape, so it reads at 16px and on the rail.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-6 shrink-0', className)}>
      <rect width="24" height="24" rx="7" fill="currentColor" />
      <rect x="6" y="13" width="12" height="3" rx="1.5" fill="var(--brass)" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="font-serif text-[18px] leading-none font-semibold tracking-[-0.02em]">ledgerline</span>
    </span>
  )
}
