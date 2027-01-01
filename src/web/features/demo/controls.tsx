import { Link } from '@tanstack/react-router'
import type { ShellEntity } from '@/web/features/shell'
import { BackendHealth } from './backend-health'
import { ConsoleControl } from './console-control'
import { IdChecksControl, RoleControl, TimeSpeedControl } from './demo-settings'
import { PaymentsControl } from './payments-control'
import { ResetDemo } from './reset-demo'

interface ControlsProps {
  entity?: ShellEntity
  onClose: () => void
}

/** The sheet's contents, in the canvas order. Only rendered while open, so nothing polls when it's closed. */
export function Controls({ entity, onClose }: ControlsProps) {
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
