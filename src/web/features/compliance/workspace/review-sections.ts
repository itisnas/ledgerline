import { FileText, Search, Shield, type LucideIcon } from 'lucide-react'
import { z } from 'zod'
import type { SectionName } from '@/contract'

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
])
export type WorkspaceSection = z.infer<typeof WorkspaceSection>

export const WorkspaceSearch = z.object({ section: WorkspaceSection.optional() })

export type ClientSection = { key: WorkspaceSection; name: SectionName; label: string }

/** In the client's order (canvas CmpWorkspace, "Client’s sections"). */
export const CLIENT_SECTIONS: ClientSection[] = [
  { key: 'type', name: 'Entity type', label: 'Entity type' },
  { key: 'company', name: 'Company details', label: 'Company details' },
  { key: 'profile', name: 'Business profile', label: 'Business profile' },
  { key: 'people', name: 'People', label: 'People' },
  { key: 'identity', name: 'Verify your identity', label: 'Verify your identity' },
  { key: 'documents', name: 'Documents', label: 'Documents' },
  { key: 'declarations', name: 'Declarations and review', label: 'Declarations' },
]

/** The client's section the address names; none for the reviewer's own. */
export const clientSection = (key: WorkspaceSection) => CLIENT_SECTIONS.find((candidate) => candidate.key === key)

type ReviewTool = { label: string; icon: LucideIcon }

export type ToolSection = 'screening' | 'risk'

/** The reviewer's own sections (canvas CmpWorkspace, "Review"). */
export const REVIEW_TOOLS: (ReviewTool & { key: ToolSection })[] = [
  { key: 'screening', label: 'Screening', icon: Search },
  { key: 'risk', label: 'Risk assessment', icon: Shield },
]

/** The reviewer's tools still to come, each with its slice of the console. */
export const COMING_TOOLS: (ReviewTool & { slice: string })[] = [
  { label: 'Notes and audit', icon: FileText, slice: '3.9' },
]
