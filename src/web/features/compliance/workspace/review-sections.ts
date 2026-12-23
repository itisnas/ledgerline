import { FileText, Search, Shield, type LucideIcon } from 'lucide-react'
import { z } from 'zod'
import type { SectionName } from '@/contract'

/** The client's sections, as the workspace's address names them. */
export const WorkspaceSection = z.enum([
  'type',
  'company',
  'profile',
  'people',
  'identity',
  'documents',
  'declarations',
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

export function clientSection(key: WorkspaceSection) {
  const section = CLIENT_SECTIONS.find((candidate) => candidate.key === key)
  if (!section) throw new Error(`No section ${key}`)

  return section
}

/** The reviewer's own tools, each arriving with its slice of the console. */
export const REVIEW_TOOLS: { label: string; icon: LucideIcon; slice: string }[] = [
  { label: 'Screening', icon: Search, slice: '3.5' },
  { label: 'Risk assessment', icon: Shield, slice: '3.5' },
  { label: 'Notes and audit', icon: FileText, slice: '3.9' },
]
