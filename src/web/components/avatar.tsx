import { Avatar as ShadcnAvatar, AvatarFallback } from '@/web/components/ui/avatar'
import { cn } from '@/web/lib/utils'

export type AvatarTone = 'primary' | 'neutral' | 'warning' | 'compliance'

/**
 * The initial's colour is important: a highlighted shadcn menu row recolours everything inside it, which would hide
 * the initial in its circle.
 */
const TONE: Record<AvatarTone, string> = {
  primary: 'bg-primary-fill text-on-primary!',
  neutral: 'bg-neutral-bg text-neutral!',
  warning: 'bg-warning-bg text-warning!',
  compliance: 'bg-primary-text text-on-primary!',
}

interface AvatarProps {
  initials: string
  tone?: AvatarTone
  /** 24px, or the canvas's full 32px `.avatar`. */ size?: 'sm' | 'default'
  className?: string
}

/** Initials in a circle (canvas `.avatar`). Decorative: the name always sits beside it. */
export function Avatar({ initials, tone = 'neutral', size = 'sm', className }: AvatarProps) {
  return (
    <ShadcnAvatar aria-hidden="true" size={size} className={cn('after:border-line', className)}>
      <AvatarFallback className={cn('font-semibold', size === 'sm' ? 'text-[10px]' : 'text-table', TONE[tone])}>
        {initials}
      </AvatarFallback>
    </ShadcnAvatar>
  )
}
