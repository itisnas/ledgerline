import { lazyRouteComponent } from '@tanstack/react-router'
import { useEffect } from 'react'
import { Panel } from '@/web/components/panel'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/web/components/sheet'
import { Skeleton } from '@/web/components/skeleton'
import type { ShellEntity } from '@/web/features/shell'
import { useToggle } from '@/web/lib/use-toggle'

// Apart from the shell, which every page waits for: it brings the form code. Lazy as the transfer dialog's form is.
const Controls = lazyRouteComponent(() => import('./controls'), 'Controls')

const loadControls = () => void Controls.preload?.()

/** Three cards' worth: it shows only when the sheet is opened before its code is here. */
function SheetSkeleton() {
  return (
    <div className="flex flex-col gap-2.5 px-5 py-4">
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
      <Skeleton className="h-32" />
    </div>
  )
}

/** The “Demo” pill and the Demo controls sheet. Presenter tools, not part of the product. */
export function DemoControls({ entity }: { entity?: ShellEntity }) {
  const [open, sheet] = useToggle()

  // Once the page has drawn, so they are ready before anyone opens them, and still open if the connection drops.
  useEffect(loadControls, [])

  return (
    <Sheet open={open} onOpenChange={sheet.set}>
      <SheetTrigger className="demo-pill demo-trigger">Demo</SheetTrigger>
      <SheetContent className="gap-0 data-[side=right]:w-120">
        <div className="flex items-center gap-2.5 border-b border-line py-4 ps-5 pe-14">
          <span className="demo-pill h-6 px-2 text-caption">Demo</span>
          <SheetTitle>Demo controls</SheetTitle>
        </div>
        <Panel
          className="min-h-0 flex-1 rounded-none border-0 bg-paper shadow-none"
          skeleton={<SheetSkeleton />}
          what="the demo controls"
          onRetry={loadControls}
        >
          {open && <Controls entity={entity} onClose={sheet.off} />}
        </Panel>
        <p className="border-t border-line px-5 py-2.5 text-caption text-ink-muted">
          Internal tool. Not part of the product.
        </p>
      </SheetContent>
    </Sheet>
  )
}
