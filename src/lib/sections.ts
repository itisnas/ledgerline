import { Building2, Briefcase, FileText, Layers, ListChecks, ScanFace, Users, type LucideIcon } from 'lucide-react'
import type { SectionName } from '@/api/contract'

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
    hint: 'Registered name, number and address.',
    description: 'Registered details, found from Companies House.',
    short: 'Company',
    icon: Building2,
  },
  'Business profile': {
    step: 'business-profile',
    hint: 'What you do and the money you move.',
    description: 'What you do, where, and how much you’ll move.',
    short: 'Profile',
    icon: Briefcase,
  },
  People: {
    step: 'people',
    hint: 'Directors, owners and signatories.',
    description: 'Directors, owners of 25% or more, and signatories.',
    short: 'People',
    icon: Users,
  },
  'Verify your identity': {
    step: 'verify-identity',
    hint: 'Your own ID and a quick selfie.',
    description: 'Your own ID document and a quick selfie.',
    short: 'Identity',
    icon: ScanFace,
  },
  Documents: {
    step: 'documents',
    hint: 'Incorporation, proof of address and ownership.',
    description: 'Incorporation, proof of address and ownership.',
    short: 'Documents',
    icon: FileText,
  },
  'Declarations and review': {
    step: 'review',
    hint: 'Check everything and submit.',
    description: 'Check everything and confirm it’s true.',
    short: 'Review',
    icon: ListChecks,
  },
}
