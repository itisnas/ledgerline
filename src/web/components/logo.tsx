import { cn } from '@/web/lib/utils'

/** The mark: a brass note head on two short ledger lines. Lines take the current text colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-6 shrink-0', className)}>
      <rect x="1" y="5" width="22" height="3" rx="1.5" fill="currentColor" />
      <ellipse cx="12" cy="14" rx="7" ry="5" fill="var(--brass)" transform="rotate(-22 12 14)" />
      <rect x="1" y="15" width="22" height="3" rx="1.5" fill="currentColor" />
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
