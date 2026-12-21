import type { ComponentProps } from 'react'
import { Checkbox as ShadcnCheckbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'

/** shadcn's Checkbox with the text fields' border, so an empty box reads as a control. */
export function Checkbox({ className, ...props }: ComponentProps<typeof ShadcnCheckbox>) {
  return <ShadcnCheckbox className={cn('rounded-[4px] border-control bg-surface', className)} {...props} />
}
