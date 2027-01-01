import { Building2, FileText, IdCard, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { SECTION, type ApplicationPerson, type CaseFile, type RegisteredCompany, type SectionName } from '@/contract'
import { fieldLabel } from '@/domain/compliance/field-names'
import { documentChecklist } from '@/domain/onboarding/documents'
import { personName } from '@/domain/onboarding/people'
import { Button } from '@/web/components/button'
import { Sheet, SheetClose, SheetTrigger } from '@/web/components/sheet'
import { plural } from '@/web/lib/format'
import type { OpenSheetProps } from '../review-sections'
import { CompaniesHouse } from './companies-house'
import { differencesOf } from './comparisons'
import { DocumentViewer } from './document-viewer'
import { EvidenceFrame } from '../evidence-frame'
import { IdResults } from './id-results'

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

  return { label: `Flag ${fieldLabel(file.application, { section: SECTION.company_details, field })}`, field }
}

/** "Andrew Mensah" for one person, "2 people" for more (canvas CmpPeople). */
function peopleSub(people: ApplicationPerson[]) {
  const [first] = people
  if (first && people.length === 1) return personName(first)

  return `${people.length} people`
}

/** What the open section can be checked against, if anything (canvas CmpEvidence). */
function evidenceFor(file: CaseFile, sectionName: SectionName): Evidence | undefined {
  const { application, register } = file
  const { people } = application
  const proof = application.documents.proofOfAddress

  if (sectionName === SECTION.company_details && register) {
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

  if (sectionName === SECTION.people && people.length > 0) {
    return {
      sheet: 'identity-results',
      button: 'ID results',
      title: 'Identity results',
      sub: peopleSub(people),
      icon: IdCard,
      body: <IdResults file={file} />,
    }
  }

  if (sectionName === SECTION.documents && proof) {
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

interface EvidenceSheetProps extends OpenSheetProps {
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
