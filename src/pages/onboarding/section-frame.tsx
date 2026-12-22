import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { APPLICATION_SECTIONS, type Application, type SectionName } from '@/api/contract'
import { Button } from '@/components/button'
import { sectionNumber } from '@/lib/sections'

type SectionFrameProps = {
  application: Application
  section: SectionName
  /** The line under the title: what the section is for. */
  intro: string
  /** The end column, e.g. "Why we ask". */
  aside: ReactNode
  /** The footer's save state, e.g. "Last saved 14:20". */
  saveState: string
  busy: boolean
  onSaveAndExit: () => void
  onSaveAndContinue: () => void
  children: ReactNode
}

/** Every section page's layout (canvas onboarding sections): back link, title, form and end column, then the save footer. */
export function SectionFrame({ application, section, intro, aside, saveState, busy, onSaveAndExit, onSaveAndContinue, children }: SectionFrameProps) {
  const position = `Section ${sectionNumber(section)} of ${APPLICATION_SECTIONS}`
  return (
    <>
      <Link to="/onboarding/$appId" params={{ appId: application.id }} className="back-link">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to application overview
      </Link>
      <div className="flex max-w-[760px] flex-col gap-1">
        <span className="text-caption text-ink-muted">
          {position} · {application.entityName}
        </span>
        <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{section}</h1>
        <p className="text-ink-muted">{intro}</p>
      </div>
      <div className="section-grid">
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
        {aside}
      </div>
      <div className="section-footer">
        <span className="text-table text-ink-muted">
          {position} · <span role="status">{saveState}</span>
        </span>
        <span className="flex-1" />
        <Button variant="secondary" onClick={onSaveAndExit} disabled={busy}>
          Save and exit
        </Button>
        <Button onClick={onSaveAndContinue} loading={busy}>
          Save and continue
        </Button>
      </div>
    </>
  )
}
