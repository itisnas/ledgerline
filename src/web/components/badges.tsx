import { CheckCheck, Eye, FilePen, Shield, type LucideIcon } from 'lucide-react'
import { cn } from '@/web/lib/utils'
import type { RiskRating, Role } from '@/contract'
import { RISK_RATING_LABEL } from '@/domain/compliance/labels'
import { RISK_TONE, STATUS_TONE, type Status, type Tone } from '@/web/lib/status'
import { ROLE_LABEL } from '@/domain/banking/access'

const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-success-bg text-success',
  info: 'bg-info-bg text-info',
  warning: 'bg-warning-bg text-warning',
  danger: 'bg-danger-bg text-danger',
  neutral: 'bg-neutral-bg text-neutral',
}

interface ToneBadgeProps {
  tone: Tone
  children: React.ReactNode
  className?: string
}

/** A dot and a few words in a tone, e.g. "2 to fix" in danger. */
export function ToneBadge({ tone, children, className }: ToneBadgeProps) {
  return (
    <span
      className={cn(
        'tone-badge',
        'before:size-1.5 before:shrink-0 before:rounded-full before:bg-current',
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

interface StatusBadgeProps {
  status: Status
  label?: string
  className?: string
}

/** The status in its tone. `label` replaces the text, e.g. "Draft · 43%". */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  return (
    <ToneBadge tone={STATUS_TONE[status]} className={className}>
      {label ?? status}
    </ToneBadge>
  )
}

export function CountBadge({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-4.5 min-w-5 items-center justify-center rounded-full bg-brass px-1.5 text-[11px] leading-none font-semibold text-on-brass tabular-nums',
        className,
      )}
    >
      {count}
    </span>
  )
}

const ROLE_ICON: Record<Role, LucideIcon> = {
  administrator: Shield,
  approver: CheckCheck,
  reviewer: FilePen,
  viewer: Eye,
}

interface RoleBadgeProps {
  role: Role
  label?: string
  className?: string
}

/** The role's icon and name. `label` replaces the text, e.g. "Administrator in Acme Corp". */
export function RoleBadge({ role, label, className }: RoleBadgeProps) {
  const Icon = ROLE_ICON[role]

  return (
    <span
      className={cn(
        'inline-flex h-5.5 items-center gap-1.25 rounded-full bg-neutral-bg px-2 text-caption font-medium whitespace-nowrap text-neutral',
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-3" strokeWidth={1.75} />
      {label ?? ROLE_LABEL[role]}
    </span>
  )
}

/** Small neutral pill, e.g. "Sample" or "5 currencies". */
export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-full bg-neutral-bg px-1.75 text-tag font-medium whitespace-nowrap text-neutral',
        className,
      )}
    >
      {children}
    </span>
  )
}

const RISK_LEVEL: Record<RiskRating, number> = { low: 1, medium: 2, high: 3 }

const TONE_TEXT: Record<Tone, string> = {
  success: 'text-success',
  info: 'text-info',
  warning: 'text-warning',
  danger: 'text-danger',
  neutral: 'text-neutral',
}

const BAR_HEIGHT = ['h-1.5', 'h-2.25', 'h-3']

/** A risk rating as three rising bars, filled to its level in its tone, so the level reads without colour too. */
export function RiskMeter({ risk, className }: { risk: RiskRating; className?: string }) {
  const level = RISK_LEVEL[risk]
  const tone = RISK_TONE[risk]

  return (
    <span aria-hidden="true" className={cn('inline-flex h-3 shrink-0 items-end gap-0.5', TONE_TEXT[tone], className)}>
      {BAR_HEIGHT.map((height, index) => (
        <span key={height} className={cn('w-0.75 rounded-full', height, index < level ? 'bg-current' : 'bg-line')} />
      ))}
    </span>
  )
}

/** The rating in its tone, its meter in place of the dot. */
export function RiskBadge({ risk, className }: { risk: RiskRating; className?: string }) {
  return (
    <span className={cn('tone-badge', TONE_CLASS[RISK_TONE[risk]], className)}>
      <RiskMeter risk={risk} />
      {RISK_RATING_LABEL[risk]}
    </span>
  )
}
