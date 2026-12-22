import type { ReactNode } from 'react'
import type { Application, SectionName } from '@/contract'
import { sectionAt } from '@/web/lib/sections'
import { BusinessProfileSection } from './business-profile-section'
import { CompanyDetailsSection } from './company-details-section'
import { DocumentsSection } from './documents-section'
import { EntityTypeSection } from './entity-type-section'
import { IdentitySection } from './identity-section'
import { PeopleSection } from './people-section'
import { ReviewSection } from './review-section'

/** Each section's page. */
const PAGE: Record<SectionName, (props: { application: Application }) => ReactNode> = {
  'Entity type': EntityTypeSection,
  'Company details': CompanyDetailsSection,
  'Business profile': BusinessProfileSection,
  People: PeopleSection,
  'Verify your identity': IdentitySection,
  Documents: DocumentsSection,
  'Declarations and review': ReviewSection,
}

/** The section at /onboarding/:appId/:step. */
export function SectionPage({ application, step }: { application: Application; step: string }) {
  const section = sectionAt(step)
  if (!section) throw new Error(`No section is at “${step}”`)

  const Page = PAGE[section]

  return <Page key={application.id} application={application} />
}
