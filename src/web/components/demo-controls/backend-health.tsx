import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity } from 'lucide-react'
import { apiClient } from '@/web/api/client'
import { demoHealthQuery, sessionKeys } from '@/web/api/session'
import { endpoints, SERVICE_LABEL, SERVICES, type DemoHealthUpdate, type Service } from '@/contract'
import { Segmented } from '@/web/components/segmented'
import { Button } from '@/web/components/button'
import { ControlCard } from './control-card'
import { healthNote, MODES } from './health-note'

function useDemoHealth() {
  const queryClient = useQueryClient()
  const query = useQuery({
    ...demoHealthQuery(),
    // A scheduled outage changes the mode on its own, so keep checking while one is set.
    refetchInterval: (q) => (q.state.data?.schedule ? 5_000 : false),
  })

  const mutation = useMutation({
    mutationFn: (update: DemoHealthUpdate) => apiClient.send(endpoints.updateDemoHealth, update),
    onSuccess: (next) => {
      queryClient.setQueryData(sessionKeys.demoHealth, next)
      void queryClient.refetchQueries({ queryKey: sessionKeys.health })
    },
  })

  return { health: query.data, update: mutation.mutate }
}

function ServicePicker({ selected, onPick }: { selected: Service; onPick: (service: Service) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-ink-muted">Partial outage affects</span>
      {SERVICES.map((service) => (
        <button
          key={service}
          type="button"
          aria-pressed={selected === service}
          onClick={() => onPick(service)}
          className="chip-toggle"
        >
          {SERVICE_LABEL[service]}
        </button>
      ))}
    </div>
  )
}

function ScheduleButton({ scheduled, onToggle }: { scheduled: boolean; onToggle: () => void }) {
  return (
    <Button variant="tertiary" size="sm" onClick={onToggle}>
      {scheduled ? 'Cancel outage' : 'Schedule outage…'}
    </Button>
  )
}

export function BackendHealth() {
  const { health, update } = useDemoHealth()
  const scheduled = Boolean(health?.schedule)

  return (
    <ControlCard
      icon={Activity}
      title="Backend health"
      action={<ScheduleButton scheduled={scheduled} onToggle={() => update({ scheduleOutage: !scheduled })} />}
    >
      <Segmented
        label="Backend health"
        value={health?.mode}
        options={MODES}
        onChange={(mode) => update({ mode })}
        className="self-start"
      />
      {health?.mode === 'partial' && (
        <ServicePicker selected={health.partialService} onPick={(partialService) => update({ partialService })} />
      )}
      <p className="text-caption text-ink-muted">{health ? healthNote(health) : ''}</p>
    </ControlCard>
  )
}
