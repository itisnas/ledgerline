import type { ComponentProps } from 'react'
import {
  Field as ShadcnField,
  FieldDescription as ShadcnDescription,
  FieldError as ShadcnError,
  FieldLabel as ShadcnLabel,
} from '@/web/components/ui/field'
import { cn } from '@/web/lib/utils'

/** shadcn's Field with the boards' spacing, 6px, and ink label: only the control and its error turn red. */
export function Field({ className, ...props }: ComponentProps<typeof ShadcnField>) {
  return <ShadcnField className={cn('gap-1.5 data-[invalid=true]:text-ink', className)} {...props} />
}

export function FieldLabel({ className, ...props }: ComponentProps<typeof ShadcnLabel>) {
  return <ShadcnLabel className={cn('text-table font-medium', className)} {...props} />
}

export function FieldDescription({ className, ...props }: ComponentProps<typeof ShadcnDescription>) {
  return <ShadcnDescription className={cn('text-caption text-ink-muted', className)} {...props} />
}

/** What's wrong with the answer, in the canvas's danger text under the field. */
export function FieldError({ className, ...props }: ComponentProps<typeof ShadcnError>) {
  return <ShadcnError className={cn('text-caption font-normal text-danger', className)} {...props} />
}
