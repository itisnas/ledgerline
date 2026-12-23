import type { ComponentProps } from 'react'
import { Button as ShadcnButton } from '@/web/components/ui/button'
import { buttonVariants, shadcnVariantOf, type Look } from '@/web/components/button-variants'
import { cn } from '@/web/lib/utils'

type ButtonProps = Omit<ComponentProps<typeof ShadcnButton>, 'variant' | 'size'> &
  Look & {
    /** Shows a spinner and blocks clicks. Pass the "…ing" label as children. */
    loading?: boolean
  }

/** shadcn's Button in Ledgerline's variants, with a loading state. */
export function Button({ variant, size, className, loading = false, disabled, children, ...props }: ButtonProps) {
  return (
    <ShadcnButton
      variant={shadcnVariantOf(variant)}
      size={size}
      className={cn(buttonVariants({ variant, size }), loading && 'cursor-progress!', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-3.5 animate-spin rounded-full border-2 border-current border-e-transparent"
        />
      )}
      {children}
    </ShadcnButton>
  )
}
