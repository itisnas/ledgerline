import type { ComponentProps } from 'react'
import { TooltipContent as ShadcnContent } from '@/web/components/ui/tooltip'
import { cn } from '@/web/lib/utils'

export { Tooltip, TooltipProvider, TooltipTrigger } from '@/web/components/ui/tooltip'

/** shadcn's tooltip at the board's caption size. The role lets assistive technology (and tests) find it. */
export function TooltipContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return <ShadcnContent role="tooltip" className={cn('rounded-md px-2 text-caption', className)} {...props} />
}
