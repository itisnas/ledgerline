import { UserSearch } from 'lucide-react'
import { useRef } from 'react'
import { HIT_VERDICT, type CaseFile, type Screening, type ScreeningHit, type ScreeningList } from '@/contract'
import { HIT_VERDICT_LABEL, SCREENING_LIST_LABEL } from '@/domain/compliance/labels'
import { clearResults, openHits } from '@/domain/compliance/screening'
import { personName } from '@/domain/onboarding/people'
import { ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { formatDate, formatList } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { titlesOf } from '../case-copy'
import type { OpenSheetProps } from '../review-sections'
import { SectionHeading } from '../section-heading'
import { LIST_NAME, matchTitle, personOf } from './hit-details'
import { HitSheet } from './hit-sheet'

/** The mock checks four sanctions lists; the canvas says so on the row. */
const LIST_COUNT_SUFFIX: Record<ScreeningList, string> = { sanctions: ' · 4 lists', adverse_media: '', pep: '' }

function HitBadge({ hit }: { hit: ScreeningHit }) {
  if (!hit.resolution) return <ToneBadge tone="danger">Open</ToneBadge>

  const { verdict } = hit.resolution

  return (
    <ToneBadge tone={verdict === HIT_VERDICT.true_match ? 'danger' : 'neutral'}>{HIT_VERDICT_LABEL[verdict]}</ToneBadge>
  )
}

interface HitRowProps {
  file: CaseFile
  screening: Screening
  hit: ScreeningHit
}

function HitRow({ file, screening, hit }: HitRowProps) {
  const person = personOf(file, hit)
  const caption = [
    personName(person),
    ...titlesOf(person),
    LIST_NAME[hit.list],
    `checked ${formatDate(screening.ranAt)}`,
  ]

  return (
    <li aria-label={matchTitle(hit)} className={cn('screening-row', !hit.resolution && 'field-row-flagged')}>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-table font-semibold">{matchTitle(hit)}</span>
        <span className="text-caption text-ink-muted">{caption.join(' · ')}</span>
      </span>
      <HitBadge hit={hit} />
    </li>
  )
}

function ClearRow({ list, subjects }: { list: ScreeningList; subjects: string[] }) {
  return (
    <li aria-label={SCREENING_LIST_LABEL[list]} className="screening-row">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-table font-medium">{SCREENING_LIST_LABEL[list]}</span>
        <span className="text-caption text-ink-muted">{`${formatList(subjects)}${LIST_COUNT_SUFFIX[list]}`}</span>
      </span>
      <ToneBadge tone="success">No matches</ToneBadge>
    </li>
  )
}

const SCREENING_DETAIL = 'Sanctions, PEP and adverse media'

interface ScreeningPanelProps extends OpenSheetProps {
  file: CaseFile
  locked: boolean
}

/** The case's screening: hits first, then what each list cleared (canvas CmpScreening). */
export function ScreeningPanel({ file, locked, sheet, onSheet }: ScreeningPanelProps) {
  const reviewButton = useRef<HTMLButtonElement>(null)
  const { screening } = file
  if (!screening) {
    return (
      <>
        <SectionHeading title="Screening" detail={SCREENING_DETAIL} />
        <p className="card px-5 py-4 text-table text-ink-muted">Screening runs when the case is claimed.</p>
      </>
    )
  }

  // One button, as on the canvas: it opens the first hit still open, so resolving walks through them in turn.
  const hitToReview = openHits(screening)[0] ?? screening.hits[0]

  return (
    <>
      <SectionHeading title="Screening" detail={SCREENING_DETAIL}>
        {hitToReview && (
          <Button
            ref={reviewButton}
            variant="secondary"
            size="sm"
            aria-haspopup="dialog"
            aria-expanded={sheet === hitToReview.id}
            onClick={() => onSheet(hitToReview.id)}
          >
            <UserSearch aria-hidden="true" className="size-4" />
            {`Review ${SCREENING_LIST_LABEL[hitToReview.list]} hit`}
          </Button>
        )}
      </SectionHeading>
      {/* A sheet each, so the one closing keeps its own hit while the button moves on to the next. */}
      {screening.hits.map((hit) => (
        <HitSheet
          key={hit.id}
          file={file}
          hit={hit}
          locked={locked}
          open={sheet === hit.id}
          onClose={() => onSheet()}
          finalFocus={reviewButton}
        />
      ))}
      <ul aria-label="Screening results" className="card overflow-hidden">
        {screening.hits.map((hit) => (
          <HitRow key={hit.id} file={file} screening={screening} hit={hit} />
        ))}
        {clearResults(file.application, screening).map(({ list, subjects }) => (
          <ClearRow key={list} list={list} subjects={subjects} />
        ))}
      </ul>
      <p className="text-caption text-ink-muted">
        A True match on a sanctions list blocks approval. Every hit needs a resolution and a note.
      </p>
    </>
  )
}
