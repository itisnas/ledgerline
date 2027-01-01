import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, ScanFace, Shield } from 'lucide-react'
import { roleIn } from '@/domain/demo/demo-controls'
import { apiClient } from '@/web/api/client'
import { toastOnFailure } from '@/web/api/query-client'
import { queryKeys } from '@/web/api/query-keys'
import { demoSettingsQuery, useStoreDemoSettings } from '@/web/api/session'
import { endpoints, ROLES, type DemoSettingsUpdate, type IdCheckOutcome, type TimeSpeed } from '@/contract'
import { ROLE_LABEL } from '@/domain/banking/access'
import { Segmented } from '@/web/components/segmented'
import type { ShellEntity } from '@/web/features/shell'
import { ControlCard, CHANGE_FAILED } from './control-card'

const SPEEDS: { value: TimeSpeed; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'fast', label: 'Fast (5×)' },
]

const OUTCOMES: { value: IdCheckOutcome; label: string }[] = [
  { value: 'pass', label: 'Pass' },
  { value: 'fail', label: 'Fail' },
]

function useDemoSettings() {
  const storeSettings = useStoreDemoSettings()
  const queryClient = useQueryClient()
  const query = useQuery(demoSettingsQuery())
  const mutation = useMutation({
    mutationFn: (update: DemoSettingsUpdate) => apiClient.send(endpoints.updateDemoSettings, update),
    onSuccess: (settings, update) => {
      storeSettings(settings)
      // A role changes what the user's entities say: their actions, banners and badges.
      if (update.role) void queryClient.invalidateQueries({ queryKey: queryKeys.entities.all })
    },
    meta: toastOnFailure(CHANGE_FAILED),
  })

  return { settings: query.data, update: mutation.mutate }
}

export function RoleControl({ entity }: { entity: ShellEntity }) {
  const { settings, update } = useDemoSettings()
  const role = settings && roleIn(entity, settings)

  return (
    <ControlCard icon={Shield} title={`Role in ${entity.name}`}>
      <Segmented
        label={`Role in ${entity.name}`}
        value={role}
        options={ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
        onChange={(next) => update({ role: { entityId: entity.id, role: next } })}
        className="self-start"
      />
    </ControlCard>
  )
}

export function TimeSpeedControl() {
  const { settings, update } = useDemoSettings()

  return (
    <ControlCard icon={Clock} title="Time speed">
      <Segmented
        label="Time speed"
        value={settings?.timeSpeed}
        options={SPEEDS}
        onChange={(timeSpeed) => update({ timeSpeed })}
        className="self-start"
      />
    </ControlCard>
  )
}

/** How the ID checks of links sent from now on end, so the presenter can show a failed one. */
export function IdChecksControl() {
  const { settings, update } = useDemoSettings()

  return (
    <ControlCard icon={ScanFace} title="ID checks">
      <Segmented
        label="ID checks"
        value={settings?.idChecks}
        options={OUTCOMES}
        onChange={(idChecks) => update({ idChecks })}
        className="self-start"
      />
    </ControlCard>
  )
}
