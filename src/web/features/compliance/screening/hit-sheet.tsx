import { UserSearch } from 'lucide-react'
import { useId, type RefObject } from 'react'
import { ResolveHitRequest, type CaseFile, type ScreeningHit } from '@/contract'
import { HIT_VERDICT_LABEL, SCREENING_LIST_LABEL } from '@/domain/compliance/labels'
import { Button } from '@/web/components/button'
import { Sheet } from '@/web/components/sheet'
import { formatDate, plural } from '@/web/lib/format'
import { useResolveHit } from '../api'
import { Difference, Match } from '../difference'
import { EvidenceFrame } from '../evidence-frame'
import { comparisons, personOf } from './hit-details'
import { ResolveForm } from './resolve-form'

function Resolution({ hit }: { hit: ScreeningHit }) {
  if (!hit.resolution) return null

  const { verdict, by, at, note } = hit.resolution

  return (
    <div className="inset-box flex flex-col gap-1 p-3 text-table">
      <span className="font-semibold">{`${HIT_VERDICT_LABEL[verdict]} · ${by.name} · ${formatDate(at)}`}</span>
      <span>{note}</span>
    </div>
  )
}

interface HitSheetProps {
  file: CaseFile
  hit: ScreeningHit
  locked: boolean
  open: boolean
  onClose: () => void
  /** The panel's one button, whichever hit it opens next. */
  finalFocus: RefObject<HTMLButtonElement | null>
}

/** The list entry beside the applicant, and the reviewer's resolution (canvas CmpScreening, the sheet). */
export function HitSheet({ file, hit, locked, open, onClose, finalFocus }: HitSheetProps) {
  const resolveHit = useResolveHit(file.application.id)
  const formId = useId()
  const person = personOf(file, hit)
  const rows = comparisons(file, hit, person)
  const differences = rows.filter((row) => !row.same)
  const resolvable = !hit.resolution && !locked

  const resolve = (resolution: ResolveHitRequest) =>
    resolveHit.mutate({ hitId: hit.id, resolution }, { onSuccess: onClose })

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <EvidenceFrame
        icon={UserSearch}
        title={`${SCREENING_LIST_LABEL[hit.list]} hit`}
        sub={`${hit.similarity}% name match`}
        finalFocus={finalFocus}
        action={
          resolvable && (
            <Button type="submit" form={formId} disabled={resolveHit.isPending}>
              Resolve hit
            </Button>
          )
        }
      >
        <div className="flex flex-col gap-3 px-4 py-3">
          <p className="evidence-heading">{plural(differences.length, 'difference')}</p>
          {differences.map((row) => (
            <Difference
              key={row.label}
              label={row.label}
              ours={['Applicant', row.applicant]}
              theirs={['Matched profile', row.matched]}
            />
          ))}
          <p className="evidence-heading">Similar</p>
          <ul className="flex flex-col">
            <Match label="Name" value={`${hit.profile.name} · ${hit.similarity}%`} />
          </ul>
          <p className="text-caption text-ink-muted">{`Source: mock ${SCREENING_LIST_LABEL[hit.list]} list (fictional).`}</p>
          {resolvable ? <ResolveForm formId={formId} onResolve={resolve} /> : <Resolution hit={hit} />}
        </div>
      </EvidenceFrame>
    </Sheet>
  )
}
