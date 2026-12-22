import { CheckCheck, Eye, FilePen, Shield, type LucideIcon } from 'lucide-react'
import { cn } from '@/web/lib/utils'
import type { Role } from '@/contract'
import { STATUS_TONE, type Status, type Tone } from '@/web/lib/status'

const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  info: 'bg-info-bg text-info',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  neutral: 'bg-neutral-bg text-neutral',
}

/** The status in its tone. `label` replaces the text, e.g. "Draft · 43%". */
export function StatusBadge({ status, label, className }: { status: Status; label?: string; className?: string }) {
  return (
    <ToneBadge tone={STATUS_TONE[status]} className={className}>
      {label ?? status}
    </ToneBadge>
  )
}

/** A dot and a few words in a tone, e.g. "2 to fix" in danger. */
export function ToneBadge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1.5 rounded-full ps-2 pe-[9px] text-caption leading-none font-medium whitespace-nowrap',
        'before:size-1.5 before:shrink-0 before:rounded-full before:bg-current',
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] min-w-5 items-center justify-center rounded-full bg-brass px-1.5 text-[11px] leading-none font-semibold text-on-brass tabular-nums',
        className,
      )}
    >
      {count}
    </span>
  )
}

const ROLE_ICON: Record<Role, LucideIcon> = {
  Administrator: Shield,
  Approver: CheckCheck,
  Reviewer: FilePen,
  Viewer: Eye,
}

/** The role's icon and name. `label` replaces the text, e.g. "Administrator in Acme Corp". */
export function RoleBadge({ role, label, className }: { role: Role; label?: string; className?: string }) {
  const Icon = ROLE_ICON[role]

  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-[5px] rounded-full bg-neutral-bg px-2 text-caption font-medium whitespace-nowrap text-neutral',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3" strokeWidth={1.75} />
      {label ?? role}
    </span>
  )
}

/** Small neutral pill, e.g. "Sample" or "5 currencies". */
export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-full bg-neutral-bg px-[7px] text-[11.5px] font-medium whitespace-nowrap text-neutral',
        className,
      )}
    >
      {children}
    </span>
  )
}
