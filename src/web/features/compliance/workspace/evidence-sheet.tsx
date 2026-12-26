import { Building2, Check, FileText, IdCard, type LucideIcon } from 'lucide-react'
import { useId, useState, type ReactNode, type RefObject } from 'react'
import type { ApplicationPerson, CaseFile, RegisteredCompany, SectionName, UploadedDocument } from '@/contract'
import { fieldLabel } from '@/domain/compliance/field-names'
import { documentChecklist } from '@/domain/onboarding/documents'
import { personName } from '@/domain/onboarding/people'
import { Avatar } from '@/web/components/avatar'
import { Button } from '@/web/components/button'
import { StatusBadge } from '@/web/components/badges'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/web/components/sheet'
import { formatDate, formatFileSize, formatFullDate, initialsOf, plural } from '@/web/lib/format'
import { datedPart, ID_CHECK, livenessScore, titlesOf } from './field-rows'
import type { OpenSheetProps } from './review-sections'

/**
 * One answer on both sides, each as the reviewer reads it. `field` is the Company details field it checks; status and
 * SIC code are the register's alone.
 */
type Comparison = { label: string; application: string; register: string; mono?: boolean; field?: string }

const fullDate = (iso: string | undefined) => (iso ? formatFullDate(iso) : '')

/** The client's answers against the register, in the canvas's order; status and SIC code are the register's alone. */
function comparisons(file: CaseFile, register: RegisteredCompany): Comparison[] {
  const details = file.application.companyDetails

  return [
    { label: 'Name', application: details.legalName ?? '', register: register.legalName, field: 'legalName' },
    {
      label: 'Number',
      application: details.companyNumber ?? '',
      register: register.companyNumber,
      mono: true,
      field: 'companyNumber',
    },
    { label: 'Status', application: register.status, register: register.status },
    {
      label: 'Incorporated',
      application: fullDate(details.incorporatedOn),
      register: fullDate(register.incorporatedOn),
      field: 'incorporatedOn',
    },
    { label: 'SIC code', application: register.sicCode, register: register.sicCode },
    {
      label: 'Registered address',
      application: details.registeredAddress ?? '',
      register: register.registeredAddress,
      field: 'registeredAddress',
    },
  ]
}

const differencesOf = (file: CaseFile, register: RegisteredCompany) =>
  comparisons(file, register).filter((row) => row.application !== row.register)

type DifferenceProps = { label: string; ours: [string, string]; theirs: [string, string] }

/** One answer that doesn't match its evidence: ours, then theirs in danger (canvas `.diff`). */
export function Difference({ label, ours: [oursLabel, ours], theirs: [theirsLabel, theirs] }: DifferenceProps) {
  return (
    <div role="group" aria-label={label} className="evidence-diff">
      <span className="text-table font-semibold">{label}</span>
      <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-x-3 gap-y-1 text-table">
        <dt className="text-ink-muted">{oursLabel}</dt>
        <dd>{ours}</dd>
        <dt className="text-ink-muted">{theirsLabel}</dt>
        <dd className="font-semibold text-danger">{theirs}</dd>
      </dl>
    </div>
  )
}

/** One answer that matches its evidence (canvas `.same`). */
export function Match({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <li className="evidence-match">
      <Check aria-hidden="true" className="size-3.5 text-success" />
      <span className="text-ink-muted">{label}</span>
      <span className={mono ? 'font-mono' : undefined}>{value}</span>
    </li>
  )
}

function CompaniesHouse({ file, register }: { file: CaseFile; register: RegisteredCompany }) {
  const differences = differencesOf(file, register)
  const matches = comparisons(file, register).filter((row) => row.application === row.register)

  return (
    <div className="flex flex-col gap-4 px-5 py-4">
      {differences.length > 0 && (
        <>
          <p className="evidence-heading">{plural(differences.length, 'difference')}</p>
          {differences.map((row) => (
            <Difference
              key={row.label}
              label={row.label}
              ours={['Application', row.application]}
              theirs={['Companies House', row.register]}
            />
          ))}
        </>
      )}
      {/* The canvas's own wording: "5 match". */}
      <p className="evidence-heading">{`${matches.length} match`}</p>
      <ul className="flex flex-col">
        {matches.map((row) => (
          <Match key={row.label} label={row.label} value={row.register} mono={row.mono} />
        ))}
      </ul>
    </div>
  )
}

/** Bars where the text would be: the mock keeps no file contents (canvas CmpEvidence `.docpage`). */
const PAGE_LINES = ['w-2/5 h-2.5 bg-control', 'w-[70%]', 'w-[55%]', 'w-[90%]', 'w-[84%]', 'w-[88%]', 'w-[60%]']

/** "Uploaded 18/11/26 · 1.1 MB · dated 02/09/26" */
function documentLine(document: UploadedDocument) {
  return [`Uploaded ${formatDate(document.uploadedAt)}`, formatFileSize(document.size), ...datedPart(document)].join(
    ' · ',
  )
}

function DocumentViewer({ document }: { document: UploadedDocument }) {
  return (
    <div className="flex flex-col gap-3 p-4">
      <div
        role="img"
        aria-label={`Placeholder first page of ${document.name}`}
        className="flex aspect-[1/1.32] flex-col gap-1.75 rounded-md border border-line bg-surface p-5.5"
      >
        {PAGE_LINES.map((line) => (
          <i key={line} className={`block h-1.5 rounded-[3px] bg-line ${line}`} />
        ))}
      </div>
      <span className="flex flex-col">
        <span className="text-table font-medium">{document.name}</span>
        <span className="text-caption text-ink-muted">{documentLine(document)}</span>
      </span>
    </div>
  )
}

/** "Director · born 22/03/1979 · United Kingdom": the seeds hold a country, not a nationality. */
function personLine(person: ApplicationPerson) {
  const born = person.dateOfBirth ? [`born ${formatFullDate(person.dateOfBirth)}`] : []
  const nationality = person.nationality ? [person.nationality] : []

  return [...titlesOf(person), ...born, ...nationality].join(' · ')
}

function Finding({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

type IdResultProps = { person: ApplicationPerson; document: string | undefined }

/**
 * One person's ID check: its result, the liveness score and document expiry once it has them, and the document shown
 * where it is known: the applicant's own, from Section 5. Others verify by link (canvas CmpPeople).
 */
function IdResult({ person, document }: IdResultProps) {
  const nameId = useId()
  const name = personName(person)

  return (
    <li aria-labelledby={nameId} className="flex flex-col gap-2.5 rounded-xl border border-line p-4">
      <div className="flex items-center gap-2.5">
        <Avatar initials={initialsOf(name).charAt(0)} tone="primary" />
        <span className="flex flex-col">
          <span id={nameId} className="text-table font-semibold">
            {name}
          </span>
          <span className="text-caption text-ink-muted">{personLine(person)}</span>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-table">
        <Finding label="ID document">
          <StatusBadge status={person.idCheck} label={ID_CHECK[person.idCheck]} />
        </Finding>
        {person.liveness !== undefined && (
          <Finding label="Liveness">
            <span className="tabular-nums">{livenessScore(person.liveness)}</span>
          </Finding>
        )}
        {document && <Finding label="Document">{document}</Finding>}
        {person.documentExpiresOn && (
          <Finding label="Expires">
            <span className="tabular-nums">{formatFullDate(person.documentExpiresOn)}</span>
          </Finding>
        )}
      </dl>
    </li>
  )
}

function IdResults({ file }: { file: CaseFile }) {
  const { people, identity } = file.application

  return (
    <ul className="flex flex-col gap-3 p-4">
      {people.map((person) => (
        <IdResult key={person.id} person={person} document={person.isYou ? identity.document : undefined} />
      ))}
    </ul>
  )
}

/** "Andrew Mensah" for one person, "2 people" for more (canvas CmpPeople). */
function peopleSub(people: ApplicationPerson[]) {
  const [first] = people
  if (first && people.length === 1) return personName(first)

  return `${people.length} people`
}

/** A field the evidence shows is wrong, flagged from the sheet's footer the way its row flags it. */
type FlagAction = { label: string; field: string }

type Evidence = {
  /** What the address calls it. */
  sheet: string
  button: string
  title: string
  sub: string
  icon: LucideIcon
  body: ReactNode
  flag?: FlagAction
}

/** Flag the first answer that doesn't match the register, e.g. "Flag Registered address" (canvas CmpEvidence). */
function registerFlag(file: CaseFile, register: RegisteredCompany): FlagAction | undefined {
  const field = differencesOf(file, register).find((row) => row.field)?.field
  if (!field) return undefined

  return { label: `Flag ${fieldLabel(file.application, { section: 'Company details', field })}`, field }
}

/** What the open section can be checked against, if anything (canvas CmpEvidence). */
function evidenceFor(file: CaseFile, sectionName: SectionName): Evidence | undefined {
  const { application, register } = file
  const { people } = application
  const proof = application.documents.proofOfAddress

  if (sectionName === 'Company details' && register) {
    return {
      sheet: 'companies-house',
      button: 'Compare with Companies House',
      title: 'Companies House',
      sub: plural(differencesOf(file, register).length, 'difference'),
      icon: Building2,
      body: <CompaniesHouse file={file} register={register} />,
      flag: registerFlag(file, register),
    }
  }

  if (sectionName === 'People' && people.length > 0) {
    return {
      sheet: 'identity-results',
      button: 'ID results',
      title: 'Identity results',
      sub: peopleSub(people),
      icon: IdCard,
      body: <IdResults file={file} />,
    }
  }

  if (sectionName === 'Documents' && proof) {
    const files = documentChecklist(application.kind)

    return {
      sheet: 'proof-of-address',
      button: 'Open proof of address',
      title: 'Proof of address',
      sub: `${files.indexOf('proofOfAddress') + 1} of ${files.length} files`,
      icon: FileText,
      body: <DocumentViewer document={proof} />,
      flag: { label: 'Flag this document', field: 'proofOfAddress' },
    }
  }

  return undefined
}

type EvidenceFrameProps = {
  icon: LucideIcon
  title: string
  sub: string
  children: ReactNode
  /** Beside Close, e.g. "Resolve hit". */
  action?: ReactNode
  /** Takes focus once closed, where the sheet has no trigger of its own. */
  finalFocus?: RefObject<HTMLButtonElement | null>
}

/** A side sheet's insides: what it shows and of what, the evidence, then Close and any action (canvas `.sheet`). */
export function EvidenceFrame({ icon: Icon, title, sub, children, action, finalFocus }: EvidenceFrameProps) {
  return (
    <SheetContent finalFocus={finalFocus} className="gap-0 data-[side=right]:w-110">
      <div className="flex items-center gap-2 border-b border-line py-4 ps-5 pe-14">
        <Icon aria-hidden="true" className="size-4 text-ink-muted" />
        <SheetTitle>{title}</SheetTitle>
        <span className="text-caption text-ink-muted">{sub}</span>
      </div>
      <div className="flex-1 overflow-auto">{children}</div>
      <div className="sheet-footer">
        <SheetClose render={<Button variant="tertiary" />}>Close</SheetClose>
        {action}
      </div>
    </SheetContent>
  )
}

type EvidenceSheetProps = OpenSheetProps & {
  file: CaseFile
  section: SectionName
  /** Unclaimed, or someone else's: nothing can be flagged from the sheet. */
  locked: boolean
  /** Opens the field's own flag, once the sheet has closed. */
  onFlag: (field: string) => void
}

/** The evidence beside the section's fields, in a side sheet over the page; none for a section without any. */
export function EvidenceSheet({ file, section, locked, onFlag, sheet, onSheet }: EvidenceSheetProps) {
  // Closing hands focus back to the sheet's trigger, which would close a flag opened before then.
  const [flagOnClose, setFlagOnClose] = useState<string>()
  const evidence = evidenceFor(file, section)
  if (!evidence) return null

  const flagOnceClosed = (open: boolean) => {
    if (open || !flagOnClose) return

    onFlag(flagOnClose)
    setFlagOnClose(undefined)
  }

  const { icon: Icon, flag } = evidence
  const action = flag && !locked && (
    <SheetClose render={<Button variant="secondary" />} onClick={() => setFlagOnClose(flag.field)}>
      {flag.label}
    </SheetClose>
  )

  return (
    <Sheet
      open={sheet === evidence.sheet}
      onOpenChange={(open) => onSheet(open ? evidence.sheet : undefined)}
      onOpenChangeComplete={flagOnceClosed}
    >
      <SheetTrigger render={<Button variant="secondary" size="sm" />}>
        <Icon aria-hidden="true" className="size-4" />
        {evidence.button}
      </SheetTrigger>
      <EvidenceFrame icon={Icon} title={evidence.title} sub={evidence.sub} action={action}>
        {evidence.body}
      </EvidenceFrame>
    </Sheet>
  )
}
