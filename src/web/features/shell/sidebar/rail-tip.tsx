import type { ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/web/components/tooltip'

/** On the rail, labels are hidden, so each item gets a tooltip instead. */
export function RailTip({ rail, label, children }: { rail: boolean; label: string; children: ReactElement }) {
  if (!rail) return children

  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="inline-end">{label}</TooltipContent>
    </Tooltip>
  )
}
