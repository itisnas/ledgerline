import { Avatar as ShadcnAvatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

export type AvatarTone = 'primary' | 'neutral' | 'warning' | 'compliance'

const TONE: Record<AvatarTone, string> = {
  primary: 'bg-primary-fill text-on-primary',
  neutral: 'bg-neutral-bg text-neutral',
  warning: 'bg-warning-bg text-warning',
  compliance: 'bg-primary-text text-on-primary',
}

/** Initials in a circle (canvas `.avatar`). Decorative: the name always sits beside it. */
export function Avatar({ initials, tone = 'neutral', className }: { initials: string; tone?: AvatarTone; className?: string }) {
  return (
    <ShadcnAvatar aria-hidden="true" size="sm" className={cn('after:border-line', className)}>
      <AvatarFallback className={cn('text-[10px] font-semibold', TONE[tone])}>{initials}</AvatarFallback>
    </ShadcnAvatar>
  )
}

