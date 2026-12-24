import { useId, type ReactElement } from 'react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/web/components/tooltip'

/**
 * A disabled control that says why: in a tooltip on hover and focus, and as its description to assistive technology
 * (spec: disabled actions always give a one-line reason).
 */
export function WhyDisabled({ reason, children }: { reason: string; children: ReactElement }) {
  const id = useId()

  return (
    <>
      <Tooltip>
        <TooltipTrigger render={children} aria-describedby={id} />
        <TooltipContent side="bottom">{reason}</TooltipContent>
      </Tooltip>
      <span id={id} hidden>
        {reason}
      </span>
    </>
  )
}
