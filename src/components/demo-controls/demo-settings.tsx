import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight, Clock, Shield } from 'lucide-react'
import { apiClient } from '@/api/client'
import { demoSettingsQuery, sessionKeys } from '@/api/session'
import { ROLES, type DemoSettings, type DemoSettingsUpdate, type TimeSpeed } from '@/api/types'
import { DirectionSwitch } from '@/components/direction-switch'
import { Segmented } from '@/components/segmented'
import type { ShellEntity } from '@/lib/static-shell'
import { ControlCard } from './control-card'

const SPEEDS: { value: TimeSpeed; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'fast', label: 'Fast (5×)' },
]

function useDemoSettings() {
  const queryClient = useQueryClient()
  const query = useQuery(demoSettingsQuery())
  const mutation = useMutation({
    mutationFn: (update: DemoSettingsUpdate) => apiClient.put<DemoSettings>('/__demo/settings', update),
    onSuccess: (next) => queryClient.setQueryData(sessionKeys.demoSettings, next),
  })
  return { settings: query.data, update: mutation.mutate }
}

// ponytail: the role is stored but nothing reads it yet; permissions arrive with the features that need them.
export function RoleControl({ entity }: { entity: ShellEntity }) {
  const { settings, update } = useDemoSettings()
  const role = settings ? (settings.roles[entity.id] ?? entity.role) : undefined

  return (
    <ControlCard icon={Shield} title={`Role in ${entity.name}`}>
      <Segmented
        label={`Role in ${entity.name}`}
        value={role}
        options={ROLES.map((r) => ({ value: r, label: r }))}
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
      />
    </ControlCard>
  )
}

/** Direction is a browser preference, not backend state, so it changes at once without a request. */
export function DirectionControl() {
  return (
    <ControlCard icon={ArrowLeftRight} title="Direction">
      <DirectionSwitch short />
    </ControlCard>
  )
}
