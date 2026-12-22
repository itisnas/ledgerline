import type { Application } from '@/contract'
import { PageHeader } from '@/web/components/page-header'
import { Panel, PanelEmpty } from '@/web/components/panel'
import { SECTIONS, sectionAt } from '@/web/lib/sections'
import { BusinessProfileSection } from './business-profile-section'
import { CompanyDetailsSection } from './company-details-section'
import { DocumentsSection } from './documents-section'
import { EntityTypeSection } from './entity-type-section'
import { IdentitySection } from './identity-section'
import { PeopleSection } from './people-section'

/** The section at /onboarding/:appId/:step. Sections not built yet name the slice that builds them. */
export function SectionPage({ application, step }: { application: Application; step: string }) {
  const section = sectionAt(step)
  if (!section) throw new Error(`No section is at “${step}”`)
  if (section === 'Entity type') return <EntityTypeSection key={application.id} application={application} />
  if (section === 'Company details') return <CompanyDetailsSection key={application.id} application={application} />
  if (section === 'Business profile') return <BusinessProfileSection key={application.id} application={application} />
  if (section === 'People') return <PeopleSection key={application.id} application={application} />
  if (section === 'Verify your identity') return <IdentitySection key={application.id} application={application} />
  if (section === 'Documents') return <DocumentsSection key={application.id} application={application} />

  return (
    <>
      <PageHeader title={section} subtitle={application.entityName} />
      <Panel className="min-h-[360px]" skeleton={null}>
        <PanelEmpty title="Coming soon">
          {section} arrives in slice {SECTIONS[section].slice}.
        </PanelEmpty>
      </Panel>
    </>
  )
}
