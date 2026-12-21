import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { ShellEntity } from '@/lib/static-shell'
import { BackendHealth } from './backend-health'
import { DirectionControl, RoleControl, TimeSpeedControl } from './demo-settings'
import { ResetDemo } from './reset-demo'

/** The sheet's contents, in the canvas order. Only rendered while open, so nothing polls when it's closed. */
function Controls({ entity, onClose }: { entity?: ShellEntity; onClose: () => void }) {
  return (
    <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-paper px-5 py-4">
      {entity && <RoleControl entity={entity} />}
      <BackendHealth />
      <div className="grid grid-cols-2 gap-2.5">
        <TimeSpeedControl />
        <DirectionControl />
      </div>
      <div className="flex-1" />
      <div className="flex items-center justify-between gap-3">
        <ResetDemo onDone={onClose} />
        <Link to="/design-system" onClick={onClose} className="text-table font-medium text-primary-text hover:underline">
          Open the design system
        </Link>
      </div>
    </div>
  )
}

/** The “Demo” pill and the Demo controls sheet. Presenter tools, not part of the product. */
export function DemoControls({ entity }: { entity?: ShellEntity }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="demo-pill h-8 px-3 text-[12.5px]">Demo</SheetTrigger>
      <SheetContent className="w-[480px] gap-0">
        <div className="flex items-center gap-2.5 border-b border-line py-4 ps-5 pe-14">
          <span className="demo-pill h-6 px-2 text-caption">Demo</span>
          <SheetTitle>Demo controls</SheetTitle>
        </div>
        {open && <Controls entity={entity} onClose={close} />}
        <p className="border-t border-line px-5 py-2.5 text-caption text-ink-muted">Internal tool. Not part of the product.</p>
      </SheetContent>
    </Sheet>
  )
}
