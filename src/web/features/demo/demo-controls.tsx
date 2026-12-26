import { Link } from '@tanstack/react-router'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/web/components/sheet'
import type { ShellEntity } from '@/web/features/shell'
import { BackendHealth } from './backend-health'
import { ConsoleControl } from './console-control'
import { IdChecksControl, RoleControl, TimeSpeedControl } from './demo-settings'
import { PaymentsControl } from './payments-control'
import { ResetDemo } from './reset-demo'
import { useToggle } from '@/web/lib/use-toggle'

/** The sheet's contents, in the canvas order. Only rendered while open, so nothing polls when it's closed. */
function Controls({ entity, onClose }: { entity?: ShellEntity; onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-paper px-5 py-4">
      {entity && <RoleControl entity={entity} />}
      <BackendHealth />
      {entity && <PaymentsControl entityId={entity.id} onDone={onClose} />}
      <TimeSpeedControl />
      <IdChecksControl />
      <ConsoleControl onSwitch={onClose} />
      <div className="flex-1" />
      <div className="flex items-center justify-between gap-3">
        <ResetDemo onDone={onClose} />
        <Link to="/design-system" onClick={onClose} className="link text-table">
          Open the design system
        </Link>
      </div>
    </div>
  )
}

/** The “Demo” pill and the Demo controls sheet. Presenter tools, not part of the product. */
export function DemoControls({ entity }: { entity?: ShellEntity }) {
  const [open, sheet] = useToggle()

  return (
    <Sheet open={open} onOpenChange={sheet.set}>
      <SheetTrigger className="demo-pill demo-trigger">Demo</SheetTrigger>
      <SheetContent className="gap-0 data-[side=right]:w-120">
        <div className="flex items-center gap-2.5 border-b border-line py-4 ps-5 pe-14">
          <span className="demo-pill h-6 px-2 text-caption">Demo</span>
          <SheetTitle>Demo controls</SheetTitle>
        </div>
        {open && <Controls entity={entity} onClose={sheet.off} />}
        <p className="border-t border-line px-5 py-2.5 text-caption text-ink-muted">
          Internal tool. Not part of the product.
        </p>
      </SheetContent>
    </Sheet>
  )
}
