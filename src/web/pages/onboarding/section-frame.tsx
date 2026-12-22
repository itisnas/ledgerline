import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { APPLICATION_SECTIONS, type Application, type SectionName } from '@/contract'
import { isEditable } from '@/domain/applications'
import { Button } from '@/web/components/button'
import { ReadOnly } from '@/web/components/read-only'
import { ActionBar } from '@/web/components/shell/action-bar'
import { formatSavedAt } from '@/web/lib/format'
import { sectionNumber } from '@/web/lib/sections'
import { LeaveDialog } from './leave-dialog'
import type { SectionLeave } from './use-section-form'
import type { SectionSave } from './use-section-save'

type SectionFrameProps = {
  /** What the frame needs from the section's form (useSectionForm). */
  form: { application: Application; section: SectionName; save: SectionSave; leave: SectionLeave }
  /** The line under the title: what the section is for. */
  intro: string
  /** The end column, e.g. "Why we ask". */
  aside: ReactNode
  /** The save bar's main button, in place of "Save and continue", e.g. "Submit identity check". */
  primary?: ReactNode
  children: ReactNode
}

/** The save bar's words for where saving has got to. */
function saveStateOf(save: SectionSave) {
  if (save.saving) return 'Saving…'
  if (save.failed) return 'Couldn’t save your changes'

  return `Last saved ${formatSavedAt(save.saved.savedAt)}`
}

/**
 * Every section page's layout (canvas onboarding sections): back link, title, form and end column,
 * then the save bar. Leaving with unsaved answers asks first.
 */
export function SectionFrame({ form, intro, aside, primary, children }: SectionFrameProps) {
  const { application, section, save, leave } = form
  const position = `Section ${sectionNumber(section)} of ${APPLICATION_SECTIONS}`
  const editable = isEditable(application)

  return (
    <>
      <Link to="/onboarding/$appId" params={{ appId: application.id }} className="back-link">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to application overview
      </Link>
      <div className="flex max-w-190 flex-col gap-1">
        <span className="text-caption text-ink-muted">
          {position} · {application.entityName}
        </span>
        <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{section}</h1>
        <p className="text-ink-muted">{intro}</p>
      </div>
      <div className="section-grid">
        {/* Once it's with compliance, nothing in the form can change: the fieldset disables native controls, ReadOnly our Base UI ones. */}
        <ReadOnly value={!editable}>
          <fieldset disabled={!editable} className="flex min-w-0 flex-col gap-5">
            {children}
          </fieldset>
        </ReadOnly>
        {aside}
      </div>
      <ActionBar>
        <span className="text-table text-ink-muted">
          {position} · {editable ? <span role="status">{saveStateOf(save)}</span> : 'Read only: this application is with compliance.'}
        </span>
        {editable && (
          <>
            <span className="flex-1" />
            <Button variant="secondary" onClick={() => void leave.toOverview()} disabled={leave.busy}>
              Save and exit
            </Button>
            {primary ?? (
              <Button onClick={() => void leave.toNextSection()} loading={leave.busy}>
                Save and continue
              </Button>
            )}
          </>
        )}
      </ActionBar>
      <LeaveDialog section={section} unsaved={save.unsaved} save={save.flush} />
    </>
  )
}
