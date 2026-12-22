import type { ComponentProps } from 'react'
import { Checkbox as ShadcnCheckbox } from '@/web/components/ui/checkbox'
import { cn } from '@/web/lib/utils'

/** shadcn's Checkbox with the text fields' border, so an empty box reads as a control. */
export function Checkbox({ className, ...props }: ComponentProps<typeof ShadcnCheckbox>) {
  return <ShadcnCheckbox className={cn('rounded-checkbox border-control bg-surface', className)} {...props} />
}
