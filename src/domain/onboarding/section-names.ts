import type { SectionName } from '@/contract'

/** Each section in words: on the page, in the API's messages to the client, and in the audit log's sentences. */
export const SECTION_LABEL: Record<SectionName, string> = {
  entity_type: 'Entity type',
  company_details: 'Company details',
  business_profile: 'Business profile',
  people: 'People',
  identity: 'Verify your identity',
  documents: 'Documents',
  declarations: 'Declarations and review',
}
