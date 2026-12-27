import type { LucideIcon } from 'lucide-react'
import type { ReactNode, RefObject } from 'react'
import { Button } from '@/web/components/button'
import { SheetClose, SheetContent, SheetTitle } from '@/web/components/sheet'

interface EvidenceFrameProps {
  icon: LucideIcon
  title: string
  sub: string
  children: ReactNode
  /** Beside Close, e.g. "Resolve hit". */
  action?: ReactNode
  /** Takes focus once closed, where the sheet has no trigger of its own. */
  finalFocus?: RefObject<HTMLButtonElement | null>
}

/** A side sheet's insides: what it shows and of what, the evidence, then Close and any action (canvas `.sheet`). */
export function EvidenceFrame({ icon: Icon, title, sub, children, action, finalFocus }: EvidenceFrameProps) {
  return (
    <SheetContent finalFocus={finalFocus} className="gap-0 data-[side=right]:w-110">
      <div className="flex items-center gap-2 border-b border-line py-4 ps-5 pe-14">
        <Icon aria-hidden="true" className="size-4 text-ink-muted" />
        <SheetTitle>{title}</SheetTitle>
        <span className="text-caption text-ink-muted">{sub}</span>
      </div>
      <div className="flex-1 overflow-auto">{children}</div>
      <div className="sheet-footer">
        <SheetClose render={<Button variant="tertiary" />}>Close</SheetClose>
        {action}
      </div>
    </SheetContent>
  )
}
