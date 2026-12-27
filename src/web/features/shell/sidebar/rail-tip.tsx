import type { ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/web/components/tooltip'

interface RailTipProps {
  rail: boolean
  label: string
  children: ReactElement
}

/** On the rail, labels are hidden, so each item gets a tooltip instead. */
export function RailTip({ rail, label, children }: RailTipProps) {
  if (!rail) return children

  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="inline-end">{label}</TooltipContent>
    </Tooltip>
  )
}
