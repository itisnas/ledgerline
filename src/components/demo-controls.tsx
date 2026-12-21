import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { apiClient } from '@/api/client'
import { demoHealthQuery, sessionKeys } from '@/api/session'
import { SERVICE_LABEL, SERVICES, type DemoHealth, type DemoHealthUpdate, type Service } from '@/api/types'
import { Segmented } from '@/components/segmented'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { healthNote, MODES } from './demo-health'

function useDemoHealth() {
  const queryClient = useQueryClient()
  const query = useQuery({
    ...demoHealthQuery(),
    // A scheduled outage changes the mode on its own, so keep checking while one is set.
    refetchInterval: (q) => (q.state.data?.schedule ? 5_000 : false),
  })
  const mutation = useMutation({
    mutationFn: (update: DemoHealthUpdate) => apiClient.put<DemoHealth>('/__demo/health', update),
    onSuccess: (next) => {
      queryClient.setQueryData(sessionKeys.demoHealth, next)
      void queryClient.refetchQueries({ queryKey: sessionKeys.health })
    },
  })
  return { health: query.data, update: mutation.mutate }
}

function ControlCard({ icon: Icon, title, action, children }: { icon: LucideIcon; title: string; action: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-[10px] border border-line bg-surface p-3">
      <div className="flex items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary-text">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <h3 className="flex-1 text-table font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  )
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

function BackendHealth() {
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

/** The “Demo” pill and the Demo controls sheet. Presenter tools, not part of the product. */
export function DemoControls() {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="demo-pill h-8 px-3 text-[12.5px]">Demo</SheetTrigger>
      <SheetContent className="w-[480px] gap-0">
        <div className="flex items-center gap-2.5 border-b border-line py-4 ps-5 pe-14">
          <span className="demo-pill h-6 px-2 text-caption">Demo</span>
          <SheetTitle>Demo controls</SheetTitle>
        </div>
        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-paper px-5 py-4">{open && <BackendHealth />}</div>
        <p className="border-t border-line px-5 py-2.5 text-caption text-ink-muted">Internal tool. Not part of the product.</p>
      </SheetContent>
    </Sheet>
  )
}
