import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useRef, type ReactNode, type Ref } from 'react'
import { APPLICATION_STATUS, APPLICATION_SECTIONS, type Application, type SectionName } from '@/contract'
import { isEditable } from '@/domain/onboarding/applications'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/skeleton'
import { LoadingRegion, SkeletonLine } from '@/web/components/skeletons'
import { ReadOnly } from '@/web/components/read-only'
import { ActionBar } from '@/web/components/action-bar'
import { formatSavedAt } from '@/web/lib/format'
import { sectionNumber } from '../section-list'
import { LeaveDialog } from './leave-dialog'
import { SECTION_COPY } from './section-copy'
import { AsideSkeleton, SectionFormSkeleton } from './section-skeletons'
import type { LoadLatest, SectionLeave } from './use-section-form'
import type { SectionSave } from './use-section-save'

/** The save bar's words for where saving has got to. */
function saveStateOf(save: SectionSave, loadLatest: LoadLatest | undefined) {
  if (loadLatest) return 'This section was changed somewhere else. Loading the latest replaces what’s here.'
  if (save.saving) return 'Saving…'
  if (save.failed) return 'Couldn’t save your changes'

  return `Last saved ${formatSavedAt(save.saved.savedAt)}`
}

/** Why a section can't be changed: still with compliance, or closed. */
const readOnlyReason = (application: Application) =>
  application.status === APPLICATION_STATUS.rejected
    ? 'Read only: this application was rejected.'
    : 'Read only: this application is with compliance.'

const positionOf = (section: SectionName) => `Section ${sectionNumber(section)} of ${APPLICATION_SECTIONS}`

interface SectionHeaderProps {
  appId: string
  section: SectionName
  /** The application's name, or its skeleton while it loads. */
  name: ReactNode
  /** The line under the title, or its skeleton while it loads. */
  intro: ReactNode
  titleRef?: Ref<HTMLHeadingElement>
}

/** Back link, "Section 2 of 7 · Mu Trading", the title and its intro: the same before and after the answers load. */
function SectionHeader({ appId, section, name, intro, titleRef }: SectionHeaderProps) {
  return (
    <>
      <Link to="/onboarding/$appId" params={{ appId }} className="back-link">
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to application overview
      </Link>
      <div className="flex max-w-190 flex-col gap-1">
        <span className="text-caption text-ink-muted">
          {positionOf(section)} · {name}
        </span>
        <h1 ref={titleRef} tabIndex={-1} className="font-serif text-page font-semibold tracking-title outline-none">
          {SECTION_LABEL[section]}
        </h1>
        <p className="text-ink-muted">{intro}</p>
      </div>
    </>
  )
}

/** Two lines, as long as Verify your identity's intro, the one that names the applicant. */
function IntroSkeleton() {
  return (
    <>
      <SkeletonLine className="w-full" />
      <SkeletonLine className="w-1/5" />
    </>
  )
}

/** What the frame needs from the section's form (useSectionForm). */
interface FrameForm {
  application: Application
  section: SectionName
  save: SectionSave
  leave: SectionLeave
  loadLatest?: LoadLatest | undefined
}

interface SaveBarProps {
  form: FrameForm
  /** The main button, in place of "Save and continue". */
  primary: ReactNode
  /** Called once the latest answers have replaced those on screen. */
  onLoaded: () => void
}

/** What comes next: loading the latest when the answers changed somewhere else, or moving on. */
function MainButton({ form: { leave, loadLatest }, primary, onLoaded }: SaveBarProps) {
  if (loadLatest) {
    return (
      <Button onClick={() => loadLatest.load(onLoaded)} loading={loadLatest.loading}>
        Load latest
      </Button>
    )
  }

  return (
    primary ?? (
      <Button onClick={() => void leave.toNextSection()} loading={leave.busy}>
        Save and continue
      </Button>
    )
  )
}

/** The bar under every section: where saving has got to, then the ways on, or why nothing can change. */
function SaveBar(props: SaveBarProps) {
  const { application, section, save, leave, loadLatest } = props.form
  const position = positionOf(section)

  if (!isEditable(application)) {
    return (
      <ActionBar>
        <span className="text-table text-ink-muted">
          {position} · {readOnlyReason(application)}
        </span>
      </ActionBar>
    )
  }

  return (
    <ActionBar>
      <span className="text-table text-ink-muted">
        {position} · <span role="status">{saveStateOf(save, loadLatest)}</span>
      </span>
      <span className="flex-1" />
      <Button
        variant="secondary"
        onClick={() => void leave.toOverview()}
        disabled={leave.busy || loadLatest !== undefined}
      >
        Save and exit
      </Button>
      <MainButton {...props} />
    </ActionBar>
  )
}

interface SectionFrameProps {
  form: FrameForm
  /** The line under the title, and the end column: the section's own copy (SECTION_COPY) unless given. */
  intro?: string
  aside?: ReactNode
  /** The save bar's main button, in place of "Save and continue", e.g. "Submit identity check". */
  primary?: ReactNode
  children: ReactNode
}

/**
 * Every section page's layout (canvas onboarding sections): back link, title, form and end column,
 * then the save bar. Leaving with unsaved answers asks first.
 */
export function SectionFrame({ form, intro, aside, primary, children }: SectionFrameProps) {
  const { application, section, save } = form
  const copy = SECTION_COPY[section]
  const editable = isEditable(application)
  const titleRef = useRef<HTMLHeadingElement>(null)

  return (
    <>
      <SectionHeader
        appId={application.id}
        section={section}
        name={application.entityName}
        intro={intro ?? copy?.intro}
        titleRef={titleRef}
      />
      <div className="section-grid">
        {/* Once it's with compliance, nothing in the form can change: the fieldset disables native controls, ReadOnly
            our Base UI ones. */}
        <ReadOnly value={!editable}>
          <fieldset disabled={!editable} className="flex min-w-0 flex-col gap-5">
            {children}
          </fieldset>
        </ReadOnly>
        {aside ?? copy?.aside}
      </div>
      {/* Loaded answers are all new, so the client reads on from the title. */}
      <SaveBar form={form} primary={primary} onLoaded={() => titleRef.current?.focus()} />
      <LeaveDialog section={section} unsaved={save.unsaved} save={save.flush} />
    </>
  )
}

/**
 * The section page before its application loads: what needs no answers (back link, title, intro, end
 * column, the save bar's buttons) draws at once, and the form as a skeleton, at the real sizes. The
 * buttons wait, since there's nothing to save yet.
 */
export function SectionFrameLoading({ appId, section }: { appId: string; section: SectionName }) {
  const copy = SECTION_COPY[section]

  return (
    <LoadingRegion what={SECTION_LABEL[section]}>
      <SectionHeader
        appId={appId}
        section={section}
        name={<Skeleton className="inline-block h-2.5 w-24 align-middle" />}
        intro={copy?.intro ?? <IntroSkeleton />}
      />
      <div className="section-grid">
        <SectionFormSkeleton section={section} />
        {copy?.aside ?? <AsideSkeleton />}
      </div>
      <ActionBar>
        <span className="text-table text-ink-muted">
          {positionOf(section)} · <Skeleton className="inline-block h-3 w-40 align-middle" />
        </span>
        <span className="flex-1" />
        <Button variant="secondary" disabled>
          Save and exit
        </Button>
        <Button disabled>Save and continue</Button>
      </ActionBar>
    </LoadingRegion>
  )
}
