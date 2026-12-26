import { use, type ComponentProps } from 'react'
import { FOCUS_RING } from '@/web/components/focus-ring'
import { Checkbox as ShadcnCheckbox } from '@/web/components/ui/checkbox'
import { cn } from '@/web/lib/utils'
import { ReadOnly } from './read-only'

/**
 * shadcn's Checkbox with the text fields' border, so an empty box reads as a control. Base UI's isn't a native input, so
 * it is dimmed by `data-disabled`: shadcn's `disabled:` never matches it.
 */
export function Checkbox({ className, disabled, ...props }: ComponentProps<typeof ShadcnCheckbox>) {
  const readOnly = use(ReadOnly)

  return (
    <ShadcnCheckbox
      className={cn('rounded-checkbox border-control bg-surface data-disabled:opacity-50', FOCUS_RING, className)}
      disabled={disabled || readOnly}
      {...props}
    />
  )
}
