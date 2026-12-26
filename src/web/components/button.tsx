import type { ComponentProps } from 'react'
import { Button as ShadcnButton } from '@/web/components/ui/button'
import { buttonVariants, shadcnVariantOf, type Look } from '@/web/components/button-variants'
import { cn } from '@/web/lib/utils'
import { useRefusal } from './refusal'
import { WhyDisabled } from './why-disabled'

type ButtonProps = Omit<ComponentProps<typeof ShadcnButton>, 'variant' | 'size'> &
  Look & {
    /** Shows a spinner and blocks clicks. Pass the "…ing" label as children. */
    loading?: boolean
  }

/** shadcn's Button in Ledgerline's variants, with a loading state; disabled, saying why, under a Can that says no. */
export function Button({ variant, size, className, loading = false, disabled, children, ...props }: ButtonProps) {
  const refusal = useRefusal()

  const button = (
    <ShadcnButton
      variant={shadcnVariantOf(variant)}
      size={size}
      className={cn(buttonVariants({ variant, size }), loading && 'cursor-progress!', className)}
      disabled={Boolean(refusal) || disabled || loading}
      aria-busy={loading || undefined}
      {...props}
      focusableWhenDisabled={Boolean(refusal) || props.focusableWhenDisabled}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-3.5 rounded-full motion-safe:animate-spin border-2 border-current border-e-transparent"
        />
      )}
      {children}
    </ShadcnButton>
  )

  return refusal ? <WhyDisabled reason={refusal}>{button}</WhyDisabled> : button
}
