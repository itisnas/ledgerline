import type { SectionName } from '@/api/contract'

/** Each section's page under /onboarding/:appId/, and what it asks for (spec: onboarding sections). */
export const SECTIONS: Record<SectionName, { step: string; hint: string }> = {
  'Entity type': { step: 'entity-type', hint: 'What kind of business it is.' },
  'Company details': { step: 'company-details', hint: 'Registered name, number and address.' },
  'Business profile': { step: 'business-profile', hint: 'What you do and the money you move.' },
  People: { step: 'people', hint: 'Directors, owners and signatories.' },
  'Verify your identity': { step: 'verify-identity', hint: 'Your own ID and a quick selfie.' },
  Documents: { step: 'documents', hint: 'Incorporation, proof of address and ownership.' },
  'Declarations and review': { step: 'review', hint: 'Check everything and submit.' },
}
