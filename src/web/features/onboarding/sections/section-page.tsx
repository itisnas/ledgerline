import type { ReactNode } from 'react'
import type { Application, SectionName } from '@/contract'
import { sectionAt } from '../section-list'
import { BusinessProfileSection } from '../business-profile/business-profile-section'
import { CompanyDetailsSection } from '../company-details/company-details-section'
import { DocumentsSection } from '../documents/documents-section'
import { EntityTypeSection } from '../entity-type/entity-type-section'
import { IdentitySection } from '../identity/identity-section'
import type { OpenPersonProps } from '../people/open-person'
import { PeopleSection } from '../people/people-section'
import { ReviewSection } from '../review/review-section'

interface PageProps extends OpenPersonProps {
  application: Application
}

/** Each section's page; only People opens anyone. */
const PAGE: Record<SectionName, (props: PageProps) => ReactNode> = {
  entity_type: EntityTypeSection,
  company_details: CompanyDetailsSection,
  business_profile: BusinessProfileSection,
  people: PeopleSection,
  identity: IdentitySection,
  documents: DocumentsSection,
  declarations: ReviewSection,
}

interface SectionPageProps extends PageProps {
  step: string
}

/** The section at /onboarding/:appId/:step. */
export function SectionPage({ step, ...page }: SectionPageProps) {
  const section = sectionAt(step)
  if (!section) throw new Error(`No section is at “${step}”`)

  const Page = PAGE[section]

  return <Page key={page.application.id} {...page} />
}
