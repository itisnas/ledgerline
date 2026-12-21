import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity } from 'lucide-react'
import { useEffect, useState } from 'react'
import { apiClient } from '@/api/client'
import { demoHealthQuery, sessionKeys } from '@/api/session'
import type { DemoHealth, HealthMode, Service } from '@/api/types'
import { Segmented } from '@/components/segmented'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import type { DemoHealthUpdate } from '@/mocks/handlers/demo'
import { cn } from '@/lib/utils'

const MODES: { value: HealthMode; label: string; effect: string }[] = [
  { value: 'healthy', label: 'Healthy', effect: 'Normal latency, no injected errors.' },
  { value: 'degraded', label: 'Degraded', effect: 'Latency ×3. 10% of requests fail with 500 or 502.' },
  { value: 'flaky', label: 'Flaky', effect: '30% of requests fail with 503. 5% hang for 15s, then time out.' },
  { value: 'partial', label: 'Partial outage', effect: 'One service fails while the rest of the app works.' },
  { value: 'down', label: 'Down', effect: 'Every request fails with 503. Health reports down.' },
]
const SERVICES: { value: Service; label: string }[] = [
  { value: 'fx', label: 'FX' },
  { value: 'payments', label: 'Payments' },
  { value: 'onboarding', label: 'Onboarding' },
]

const time = (ms: number) => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(ms)

function Section({ icon: Icon, title, action, children }: { icon: typeof Activity; title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 rounded-[10px] border border-line bg-surface p-3">
      <div className="flex items-center gap-2.5">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary-text">
          <Icon aria-hidden="true" className="size-4" />
        </span>
        <h3 className="text-table font-semibold">{title}</h3>
        <span className="flex-1" />
        {action}
      </div>
      {children}
    </section>
  )
}

function BackendHealth() {
  const qc = useQueryClient()
  const { data } = useQuery(demoHealthQuery())
  const update = useMutation({
    mutationFn: (body: DemoHealthUpdate) => apiClient.put<DemoHealth>('/__demo/health', body),
    onSuccess: (next) => {
      qc.setQueryData(demoHealthQuery().queryKey, next)
      void qc.refetchQueries({ queryKey: sessionKeys.health })
    },
  })
  // A scheduled outage changes the effective mode on its own; keep the sheet honest while it is open.
  const schedule = data?.schedule
  useEffect(() => {
    if (!schedule) return
    const id = setInterval(() => void qc.invalidateQueries({ queryKey: demoHealthQuery().queryKey }), 5_000)
    return () => clearInterval(id)
  }, [schedule, qc])

  const mode = data?.mode
  return (
    <Section
      icon={Activity}
      title="Backend health"
      action={
        schedule ? (
          <Button variant="tertiary" size="sm" onClick={() => update.mutate({ scheduleOutage: false })}>
            Cancel outage
          </Button>
        ) : (
          <Button variant="tertiary" size="sm" onClick={() => update.mutate({ scheduleOutage: true })}>
            Schedule outage…
          </Button>
        )
      }
    >
      <Segmented
        label="Backend health"
        value={mode}
        options={MODES}
        onChange={(m) => update.mutate({ mode: m })}
        className="self-start"
      />
      {mode === 'partial' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-ink-muted">Partial outage affects</span>
          {SERVICES.map((s) => (
            <button
              key={s.value}
              type="button"
              aria-pressed={data?.partialService === s.value}
              onClick={() => update.mutate({ partialService: s.value })}
              className={cn(
                'inline-flex h-6 items-center rounded-full border border-line bg-surface px-2 text-caption font-medium text-ink-muted hover:text-ink',
                'aria-pressed:border-primary-text aria-pressed:bg-primary-tint aria-pressed:text-primary-text',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}
      <p className="text-caption text-ink-muted">
        {schedule
          ? mode === 'down'
            ? `Down until ${time(schedule.upAt)}.`
            : `Going down at ${time(schedule.downAt)} for 2 minutes.`
          : MODES.find((m) => m.value === mode)?.effect}
      </p>
    </Section>
  )
}

/** The “Demo” pill and the Demo controls sheet. Presenter tools, not part of the product. */
export function DemoControls() {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex h-8 items-center rounded-full border border-dashed border-control px-3 text-[12.5px] font-medium text-ink-muted hover:text-ink">
        Demo
      </SheetTrigger>
      <SheetContent className="gap-0 data-[side=left]:w-[480px] data-[side=left]:sm:max-w-[480px] data-[side=right]:w-[480px] data-[side=right]:sm:max-w-[480px]">
        <div className="flex items-center gap-2.5 border-b border-line py-4 ps-5 pe-14">
          <span className="inline-flex h-6 items-center rounded-full border border-dashed border-control px-2 text-caption font-medium text-ink-muted">
            Demo
          </span>
          <SheetTitle>Demo controls</SheetTitle>
        </div>
        <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-paper px-5 py-4">{open && <BackendHealth />}</div>
        <p className="border-t border-line px-5 py-2.5 text-caption text-ink-muted">Internal tool. Not part of the product.</p>
      </SheetContent>
    </Sheet>
  )
}
