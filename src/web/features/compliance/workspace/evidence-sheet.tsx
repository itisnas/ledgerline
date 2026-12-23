import { Building2, Check, FileText, IdCard, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ApplicationPerson, CaseFile, RegisteredCompany, SectionName, UploadedDocument } from '@/contract'
import { documentChecklist } from '@/domain/onboarding/documents'
import { personName } from '@/domain/onboarding/people'
import { Avatar } from '@/web/components/avatar'
import { Button } from '@/web/components/button'
import { ToneBadge } from '@/web/components/badges'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/web/components/sheet'
import { formatDate, formatFileSize, formatFullDate, initialsOf, plural } from '@/web/lib/format'
import { titlesOf } from './field-rows'

/** One answer on both sides, each as the reviewer reads it. */
type Comparison = { label: string; application: string; register: string; mono?: boolean }

const fullDate = (iso: string | undefined) => (iso ? formatFullDate(iso) : '')

/** The client's answers against the register, in the canvas's order; status and SIC code are the register's alone. */
function comparisons(file: CaseFile, register: RegisteredCompany): Comparison[] {
  const details = file.application.companyDetails

  return [
    { label: 'Name', application: details.legalName ?? '', register: register.legalName },
    { label: 'Number', application: details.companyNumber ?? '', register: register.companyNumber, mono: true },
    { label: 'Status', application: register.status, register: register.status },
    {
      label: 'Incorporated',
      application: fullDate(details.incorporatedOn),
      register: fullDate(register.incorporatedOn),
    },
    { label: 'SIC code', application: register.sicCode, register: register.sicCode },
    { label: 'Registered address', application: details.registeredAddress ?? '', register: register.registeredAddress },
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
        <span className="text-caption text-ink-muted">
          {`Uploaded ${formatDate(document.uploadedAt)} · ${formatFileSize(document.size)}`}
        </span>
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

function IdResults({ person, file }: { person: ApplicationPerson; file: CaseFile }) {
  const { identity } = file.application
  const passed = identity.check === 'Verified'

  return (
    <div className="m-4 flex flex-col gap-2.5 rounded-xl border border-line p-4">
      <div className="flex items-center gap-2.5">
        <Avatar initials={initialsOf(personName(person)).charAt(0)} tone="primary" />
        <span className="flex flex-col">
          <span className="text-table font-semibold">{personName(person)}</span>
          <span className="text-caption text-ink-muted">{personLine(person)}</span>
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-3 text-table">
        <div>
          <dt className="text-caption text-ink-muted">ID document</dt>
          <dd>
            <ToneBadge tone={passed ? 'success' : 'danger'}>{passed ? 'Passed' : identity.check}</ToneBadge>
          </dd>
        </div>
        <div>
          <dt className="text-caption text-ink-muted">Document</dt>
          <dd>{identity.document ?? 'Not given'}</dd>
        </div>
      </dl>
    </div>
  )
}

type Evidence = { button: string; title: string; sub: string; icon: LucideIcon; body: ReactNode }

/** What the open section can be checked against, if anything (canvas CmpEvidence). */
function evidenceFor(file: CaseFile, sectionName: SectionName): Evidence | undefined {
  const { application, register } = file
  const you = application.people.find((person) => person.isYou)
  const proof = application.documents.proofOfAddress

  if (sectionName === 'Company details' && register) {
    return {
      button: 'Compare with Companies House',
      title: 'Companies House',
      sub: plural(differencesOf(file, register).length, 'difference'),
      icon: Building2,
      body: <CompaniesHouse file={file} register={register} />,
    }
  }

  if (sectionName === 'People' && you) {
    return {
      button: 'ID results',
      title: 'Identity results',
      sub: personName(you),
      icon: IdCard,
      body: <IdResults person={you} file={file} />,
    }
  }

  if (sectionName === 'Documents' && proof) {
    const files = documentChecklist(application.kind)

    return {
      button: 'Open proof of address',
      title: 'Proof of address',
      sub: `${files.indexOf('proofOfAddress') + 1} of ${files.length} files`,
      icon: FileText,
      body: <DocumentViewer document={proof} />,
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
}

/** A side sheet's insides: what it shows and of what, the evidence, then Close and any action (canvas `.sheet`). */
export function EvidenceFrame({ icon: Icon, title, sub, children, action }: EvidenceFrameProps) {
  return (
    <SheetContent className="gap-0 data-[side=right]:w-110">
      <div className="flex items-center gap-2 border-b border-line py-4 ps-5 pe-14">
        <Icon aria-hidden="true" className="size-4 text-ink-muted" />
        <SheetTitle>{title}</SheetTitle>
        <span className="text-caption text-ink-muted">{sub}</span>
      </div>
      <div className="flex-1 overflow-auto">{children}</div>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
        <SheetClose render={<Button variant="tertiary" />}>Close</SheetClose>
        {action}
      </div>
    </SheetContent>
  )
}

/** The evidence beside the section's fields, in a side sheet over the page; none for a section without any. */
export function EvidenceSheet({ file, section }: { file: CaseFile; section: SectionName }) {
  const evidence = evidenceFor(file, section)
  if (!evidence) return null

  const Icon = evidence.icon

  return (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" size="sm" />}>
        <Icon aria-hidden="true" className="size-4" />
        {evidence.button}
      </SheetTrigger>
      <EvidenceFrame icon={Icon} title={evidence.title} sub={evidence.sub}>
        {evidence.body}
      </EvidenceFrame>
    </Sheet>
  )
}
