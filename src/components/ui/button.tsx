import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Rhea geometry, canvas board 0 look: 8px radius, 2px outline focus ring (base CSS), 45% disabled.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-transparent font-medium whitespace-nowrap transition-colors duration-[180ms] ease-out select-none disabled:not-aria-busy:opacity-45 aria-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        primary: 'bg-primary-fill text-on-primary enabled:hover:bg-primary-hover',
        secondary: 'border-line bg-surface text-ink enabled:hover:border-control enabled:hover:bg-paper',
        tertiary: 'h-auto! px-1! text-primary-text underline-offset-[3px] enabled:hover:underline',
        destructive: 'bg-destructive text-white enabled:hover:brightness-[.92]',
        ghost: 'text-ink-muted enabled:hover:bg-paper enabled:hover:text-ink',
      },
      size: {
        sm: 'h-7 rounded-[7px] px-2.5 text-[12.5px]',
        default: 'h-8 px-3 text-table',
        lg: 'h-9 px-4 text-body',
        icon: 'size-8',
        'icon-sm': 'size-7 rounded-[7px]',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Shows a spinner and blocks clicks. Pass the "…ing" label as children. */
    loading?: boolean
  }

function Button({ className, variant, size, loading = false, disabled, children, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), loading && 'cursor-progress!', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-current border-e-transparent" />
      )}
      {children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
