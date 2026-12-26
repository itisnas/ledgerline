import { UserSearch } from 'lucide-react'
import { useId, useRef, type RefObject } from 'react'
import { z } from 'zod'
import {
  HitVerdict,
  ResolveHitRequest,
  type ApplicationPerson,
  type CaseFile,
  type Screening,
  type ScreeningHit,
  type ScreeningList,
} from '@/contract'
import { clearResults, openHits } from '@/domain/compliance/screening'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { personName } from '@/domain/onboarding/people'
import { Button } from '@/web/components/button'
import { ToneBadge } from '@/web/components/badges'
import { FieldError } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'
import { Sheet } from '@/web/components/sheet'
import { formatDate, formatFullDate, formatList, plural } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { useResolveHit } from '../api'
import { Difference, EvidenceFrame, Match } from './evidence-sheet'
import { titlesOf } from './field-rows'
import type { OpenSheetProps } from './review-sections'
import { SectionHeading } from './section-heading'

/** How the caption names the list the entry is on (canvas CmpScreening). */
const LIST_NAME: Record<ScreeningList, string> = {
  Sanctions: 'sanctions list',
  'Adverse media': 'adverse media',
  PEP: 'politically exposed persons list',
}

/** The mock checks four sanctions lists; the canvas says so on the row. */
const LIST_COUNT_SUFFIX: Record<ScreeningList, string> = { Sanctions: ' · 4 lists', 'Adverse media': '', PEP: '' }

function personOf(file: CaseFile, hit: ScreeningHit) {
  const person = file.application.people.find((candidate) => candidate.id === hit.personId)
  if (!person) throw new Error(`${hit.id} names someone who isn’t on the application`)

  return person
}

const matchTitle = (hit: ScreeningHit) => `Possible ${hit.list} match: ${hit.similarity}% name similarity`

function HitBadge({ hit }: { hit: ScreeningHit }) {
  if (!hit.resolution) return <ToneBadge tone="danger">Open</ToneBadge>

  const { verdict } = hit.resolution

  return <ToneBadge tone={verdict === 'True match' ? 'danger' : 'neutral'}>{verdict}</ToneBadge>
}

function HitRow({ file, screening, hit }: { file: CaseFile; screening: Screening; hit: ScreeningHit }) {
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
    <li aria-label={list} className="screening-row">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-table font-medium">{list}</span>
        <span className="text-caption text-ink-muted">{`${formatList(subjects)}${LIST_COUNT_SUFFIX[list]}`}</span>
      </span>
      <ToneBadge tone="success">No matches</ToneBadge>
    </li>
  )
}

type Comparison = { label: string; applicant: string; matched: string; same: boolean }

const nationalityOf = (person: ApplicationPerson) =>
  person.nationality ? COUNTRIES[person.nationality].nationality : 'Not given'

/** The applicant beside the list entry, field by field; the name is what made it a possible match. */
function comparisons(file: CaseFile, hit: ScreeningHit, person: ApplicationPerson): Comparison[] {
  const { profile } = hit
  const position = `${titlesOf(person)[0] ?? 'Signatory'}, ${file.application.entityName}`

  return [
    {
      label: 'Date of birth',
      applicant: person.dateOfBirth ? formatFullDate(person.dateOfBirth) : 'Not given',
      matched: profile.born,
      same: person.dateOfBirth.startsWith(profile.born),
    },
    {
      label: 'Nationality',
      applicant: nationalityOf(person),
      matched: profile.nationality,
      same: nationalityOf(person) === profile.nationality,
    },
    { label: 'Position', applicant: position, matched: profile.position, same: position === profile.position },
  ]
}

function VerdictField() {
  const { value, onChange, error } = useBoundField<HitVerdict | undefined>()
  const id = useId()

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-1.5 text-table font-medium">Resolve this hit</legend>
      <RadioCards
        value={value ?? null}
        onValueChange={(verdict) => onChange(HitVerdict.parse(verdict))}
        aria-invalid={error ? true : undefined}
        className="grid-cols-1 gap-2"
      >
        <RadioCard value="False positive" title="False positive" description="A different person. The hit closes." />
        <RadioCard
          value="True match"
          title="True match"
          description="Raises the risk. On a sanctions list, blocks approval."
        />
      </RadioCards>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </fieldset>
  )
}

const NOTE_LABEL = (
  <>
    Note <span className="font-normal text-ink-muted">· required</span>
  </>
)

/** Nothing is chosen at first; submitting holds the answers to the API's own rule, and says so in its words. */
const ResolveDraft = z.object({ verdict: HitVerdict.optional(), note: z.string() })
type ResolveDraft = z.infer<typeof ResolveDraft>

const ResolveFields = ResolveDraft.pipe(ResolveHitRequest)

const NOTHING_YET: ResolveDraft = { verdict: undefined, note: '' }

type ResolveFormProps = { formId: string; onResolve: (resolution: ResolveHitRequest) => void }

/** False positive or true match, and why (canvas CmpScreening), held to the API's own rule. */
function ResolveForm({ formId, onResolve }: ResolveFormProps) {
  const form = useAppForm({
    defaultValues: NOTHING_YET,
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ResolveFields },
    onSubmit: ({ value }) => onResolve(ResolveFields.parse(value)),
  })

  return (
    <form.AppForm>
      <form.Form id={formId} className="flex flex-col gap-3">
        <form.AppField name="verdict">{() => <VerdictField />}</form.AppField>
        <form.AppField name="note">
          {(field) => <field.TextareaField label={NOTE_LABEL} className="min-h-16" />}
        </form.AppField>
      </form.Form>
    </form.AppForm>
  )
}

function Resolution({ hit }: { hit: ScreeningHit }) {
  if (!hit.resolution) return null

  const { verdict, by, at, note } = hit.resolution

  return (
    <div className="inset-box flex flex-col gap-1 p-3 text-table">
      <span className="font-semibold">{`${verdict} · ${by} · ${formatDate(at)}`}</span>
      <span>{note}</span>
    </div>
  )
}

type HitSheetProps = {
  file: CaseFile
  hit: ScreeningHit
  locked: boolean
  open: boolean
  onClose: () => void
  /** The panel's one button, whichever hit it opens next. */
  finalFocus: RefObject<HTMLButtonElement | null>
}

/** The list entry beside the applicant, and the reviewer's resolution (canvas CmpScreening, the sheet). */
function HitSheet({ file, hit, locked, open, onClose, finalFocus }: HitSheetProps) {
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
        title={`${hit.list} hit`}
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
          <p className="text-caption text-ink-muted">{`Source: mock ${hit.list} list (fictional).`}</p>
          {resolvable ? <ResolveForm formId={formId} onResolve={resolve} /> : <Resolution hit={hit} />}
        </div>
      </EvidenceFrame>
    </Sheet>
  )
}

const SCREENING_DETAIL = 'Sanctions, PEP and adverse media'

type ScreeningPanelProps = OpenSheetProps & { file: CaseFile; locked: boolean }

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
            {`Review ${hitToReview.list} hit`}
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
