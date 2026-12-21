import { CheckCheck, Eye, FilePen, Shield, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { STATUS_TONES, type Status, type Tone } from '@/lib/status'

const toneOf = Object.fromEntries(
  Object.entries(STATUS_TONES).flatMap(([tone, list]) => list.map((s) => [s, tone])),
) as Record<Status, Tone>

const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  info: 'bg-info-bg text-info',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  neutral: 'bg-neutral-bg text-neutral',
}

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1.5 rounded-full ps-2 pe-[9px] text-caption leading-none font-medium whitespace-nowrap',
        'before:size-1.5 before:shrink-0 before:rounded-full before:bg-current',
        TONE_CLASS[toneOf[status]],
        className,
      )}
    >
      {status}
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

export type Role = 'Administrator' | 'Approver' | 'Reviewer' | 'Viewer'

const ROLE_ICON: Record<Role, LucideIcon> = {
  Administrator: Shield,
  Approver: CheckCheck,
  Reviewer: FilePen,
  Viewer: Eye,
}

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  const Icon = ROLE_ICON[role]
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-[5px] rounded-full bg-neutral-bg px-2 text-caption font-medium whitespace-nowrap text-neutral',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3" strokeWidth={1.75} />
      {role}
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
