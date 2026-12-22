import { Building2, Briefcase, FileText, Layers, ListChecks, ScanFace, Users, type LucideIcon } from 'lucide-react'
import { SectionName, type ApplicationSection } from '@/api/contract'

type Section = {
  /** Its page under /onboarding/:appId/. */
  step: string
  /** The Applications page's "What's left" line. */
  hint: string
  /** The overview card's line under the title (canvas OnbOverview). */
  description: string
  /** Its label under the overview's progress bar. */
  short: string
  icon: LucideIcon
  /** The delivery-plan slice that builds its page, until it is built. */
  slice?: string
}

/** The seven onboarding sections (spec: onboarding sections). */
export const SECTIONS: Record<SectionName, Section> = {
  'Entity type': {
    step: 'entity-type',
    hint: 'What kind of business it is.',
    description: 'What kind of business you are.',
    short: 'Type',
    icon: Layers,
  },
  'Company details': {
    step: 'company-details',
    slice: '2.3',
    hint: 'Registered name, number and address.',
    description: 'Registered details, found from Companies House.',
    short: 'Company',
    icon: Building2,
  },
  'Business profile': {
    step: 'business-profile',
    slice: '2.4',
    hint: 'What you do and the money you move.',
    description: 'What you do, where, and how much you’ll move.',
    short: 'Profile',
    icon: Briefcase,
  },
  People: {
    step: 'people',
    slice: '2.5',
    hint: 'Directors, owners and signatories.',
    description: 'Directors, owners of 25% or more, and signatories.',
    short: 'People',
    icon: Users,
  },
  'Verify your identity': {
    step: 'verify-identity',
    slice: '2.6',
    hint: 'Your own ID and a quick selfie.',
    description: 'Your own ID document and a quick selfie.',
    short: 'Identity',
    icon: ScanFace,
  },
  Documents: {
    step: 'documents',
    slice: '2.7',
    hint: 'Incorporation, proof of address and ownership.',
    description: 'Incorporation, proof of address and ownership.',
    short: 'Documents',
    icon: FileText,
  },
  'Declarations and review': {
    step: 'review',
    slice: '2.8',
    hint: 'Check everything and submit.',
    description: 'Check everything and confirm it’s true.',
    short: 'Review',
    icon: ListChecks,
  },
}

/** "Section 1 of 7" counts from 1, in the contract's order. */
export function sectionNumber(name: SectionName) {
  return SectionName.options.indexOf(name) + 1
}

/** The section whose page is at /onboarding/:appId/:step, if any. */
export function sectionAt(step: string): SectionName | undefined {
  return SectionName.options.find((name) => SECTIONS[name].step === step)
}

/** "Save and continue" goes on to the next section that isn't complete, coming round to the start. None left: undefined. */
export function nextIncompleteStep(sections: ApplicationSection[], current: SectionName) {
  const from = SectionName.options.indexOf(current)
  const after = [...sections.slice(from + 1), ...sections.slice(0, from)]
  const next = after.find((section) => section.status !== 'Complete')
  return next && SECTIONS[next.name].step
}
