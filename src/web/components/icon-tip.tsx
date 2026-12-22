import type { ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/web/components/tooltip'

/** The tooltip under an icon-only button. Needs a TooltipProvider above it. */
export function IconTip({ label, children }: { label: string; children: ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}
