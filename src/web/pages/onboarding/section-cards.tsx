import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import type { Application, ApplicationSection } from '@/contract'
import { StatusBadge } from '@/web/components/badges'
import { buttonVariants } from '@/web/components/button-variants'
import { SECTIONS } from '@/web/lib/sections'
import { SECTION_ACTION } from './overview-copy'

/** Every section as a card, two to a row, in order. Sections can be done in any order. */
export function SectionCards({ application }: { application: Application }) {
  return (
    <section aria-label="Sections" className="grid grid-cols-2 gap-3">
      {application.sections.map((section, i) => (
        <SectionCard key={section.name} appId={application.id} section={section} number={i + 1} />
      ))}
    </section>
  )
}

function SectionCard({ appId, section, number }: { appId: string; section: ApplicationSection; number: number }) {
  const { icon: Icon, step, description } = SECTIONS[section.name]
  const headingId = useId()

  return (
    <article aria-labelledby={headingId} className="card flex items-start gap-3.5 p-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-primary-tint text-primary-text">
        <Icon aria-hidden="true" className="size-[18px]" strokeWidth={1.75} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-caption text-ink-muted">Section {number}</span>
        <h3 id={headingId} className="text-card-title font-semibold">
          {section.name}
        </h3>
        <p className="text-table text-ink-muted">{description}</p>
        <div className="mt-2.5 flex items-center justify-between">
          <StatusBadge status={section.status} />
          <SectionLink appId={appId} section={section} step={step} />
        </div>
      </div>
    </article>
  )
}

function SectionLink({ appId, section, step }: { appId: string; section: ApplicationSection; step: string }) {
  const { label, primary } = SECTION_ACTION[section.status]

  return (
    <Link
      to="/onboarding/$appId/$step"
      params={{ appId, step }}
      aria-label={`${label} ${section.name}`}
      className={buttonVariants({ variant: primary ? 'primary' : 'secondary', size: 'sm' })}
    >
      {label}
    </Link>
  )
}
