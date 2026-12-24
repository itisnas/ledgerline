import { buttonVariants as shadcnButtonVariants } from '@/web/components/ui/button'
import { FOCUS_RING } from '@/web/components/focus-ring'
import { cn } from '@/web/lib/utils'

type Variant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'ghost' | 'banner'
export type Size = 'sm' | 'default' | 'lg' | 'icon' | 'icon-sm'
type ShadcnVariant = 'default' | 'outline' | 'link' | 'destructive' | 'ghost'

// Canvas board 0: 8px radius, 45% when disabled but not while loading. The focus ring is FOCUS_RING;
// data-demo-focus shows it on the design-system page without real focus.
const BASE =
  'data-demo-focus:outline-2 data-demo-focus:outline-offset-2 data-demo-focus:outline-solid data-demo-focus:outline-primary-text rounded-lg transition-colors duration-180 ease-out active:not-aria-[haspopup]:translate-y-0 focus-visible:border-transparent disabled:pointer-events-auto disabled:opacity-100 disabled:not-aria-busy:opacity-45 aria-disabled:opacity-45'

/**
 * Each Ledgerline variant: the shadcn variant it builds on, and the board's colours on top. Hover only when enabled.
 */
const VARIANTS: Record<Variant, { shadcn: ShadcnVariant; look: string }> = {
  primary: {
    shadcn: 'default',
    look: 'bg-primary-fill text-on-primary hover:bg-primary-fill enabled:hover:bg-primary-hover',
  },
  secondary: {
    shadcn: 'outline',
    look: 'border-line bg-surface text-ink hover:bg-surface hover:text-ink dark:bg-surface dark:hover:bg-surface aria-expanded:bg-paper aria-expanded:text-ink enabled:hover:border-control enabled:hover:bg-paper',
  },
  tertiary: {
    shadcn: 'link',
    look: 'h-auto! px-1! text-primary-text underline-offset-[3px] hover:no-underline enabled:hover:underline',
  },
  destructive: {
    shadcn: 'destructive',
    look: 'bg-destructive text-white hover:bg-destructive dark:bg-destructive dark:hover:bg-destructive enabled:hover:brightness-[.92]',
  },
  // A secondary action on a banner: the banner's own tone, a step darker than its tint (canvas `.banner .btn-sec`).
  // Each banner class names its tone in --banner-tone.
  banner: {
    shadcn: 'outline',
    look: 'border-(--banner-tone)/38 bg-(--banner-tone)/16 text-ink hover:bg-(--banner-tone)/16 hover:text-ink dark:bg-(--banner-tone)/16 dark:hover:bg-(--banner-tone)/16 aria-expanded:bg-(--banner-tone)/26 enabled:hover:border-(--banner-tone)/55 enabled:hover:bg-(--banner-tone)/26',
  },
  ghost: {
    shadcn: 'ghost',
    look: 'text-ink-muted hover:bg-transparent hover:text-ink-muted dark:hover:bg-transparent aria-expanded:bg-paper aria-expanded:text-ink enabled:hover:bg-paper enabled:hover:text-ink',
  },
}

const SIZES: Record<Size, string> = {
  sm: 'h-7 rounded-[7px] px-2.5 text-[12.5px]',
  default: 'h-8 px-3 text-table',
  lg: 'h-9 px-4 text-body',
  icon: 'size-8',
  'icon-sm': 'size-7 rounded-[7px]',
}

/** The shadcn variant a Ledgerline variant builds on, so the stock Button doesn't fall back to its own default. */
export function shadcnVariantOf(variant: Variant = 'primary') {
  return VARIANTS[variant].shadcn
}

export type Look = { variant?: Variant; size?: Size; className?: string }

/** The button's classes, for a link that looks like a button. */
export function buttonVariants({ variant = 'primary', size = 'default', className }: Look = {}) {
  const { shadcn, look } = VARIANTS[variant]

  return cn(shadcnButtonVariants({ variant: shadcn, size }), BASE, FOCUS_RING, look, SIZES[size], className)
}
