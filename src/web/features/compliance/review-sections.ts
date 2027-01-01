import { FileText, Search, Shield, type LucideIcon } from 'lucide-react'
import { z } from 'zod'
import { SECTION, type SectionName } from '@/contract'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'

/** The client's sections, then the reviewer's own, as the workspace's address names them. */
export const WorkspaceSection = z.enum([
  'type',
  'company',
  'profile',
  'people',
  'identity',
  'documents',
  'declarations',
  'screening',
  'risk',
  'notes',
])
export type WorkspaceSection = z.infer<typeof WorkspaceSection>

export const WorkspaceSearch = z.object({
  section: WorkspaceSection.optional().catch(undefined),
  /** The open side sheet: the section's evidence, or a screening hit's id. One the section doesn't have opens nothing. */
  sheet: z.string().optional().catch(undefined),
})

/** The side sheet the address names, if any, and how to change it. */
export interface OpenSheetProps {
  sheet: string | undefined
  onSheet: (sheet?: string) => void
}

export type ClientSection = { key: WorkspaceSection; name: SectionName; label: string }

/** In the client's order (canvas CmpWorkspace, "Client’s sections"). */
export const CLIENT_SECTIONS: ClientSection[] = [
  { key: 'type', name: SECTION.entity_type, label: SECTION_LABEL.entity_type },
  { key: 'company', name: SECTION.company_details, label: SECTION_LABEL.company_details },
  { key: 'profile', name: SECTION.business_profile, label: SECTION_LABEL.business_profile },
  { key: 'people', name: SECTION.people, label: SECTION_LABEL.people },
  { key: 'identity', name: SECTION.identity, label: SECTION_LABEL.identity },
  { key: 'documents', name: SECTION.documents, label: SECTION_LABEL.documents },
  { key: 'declarations', name: SECTION.declarations, label: 'Declarations' },
]

/** The client's section the address names; none for the reviewer's own. */
export const clientSection = (key: WorkspaceSection) => CLIENT_SECTIONS.find((candidate) => candidate.key === key)

type ReviewTool = { label: string; icon: LucideIcon }

export type ToolSection = 'screening' | 'risk' | 'notes'

/** The reviewer's own sections (canvas CmpWorkspace, "Review"). */
export const REVIEW_TOOLS: (ReviewTool & { key: ToolSection })[] = [
  { key: 'screening', label: 'Screening', icon: Search },
  { key: 'risk', label: 'Risk assessment', icon: Shield },
  { key: 'notes', label: 'Notes and audit', icon: FileText },
]
