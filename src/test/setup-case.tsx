import { screen, within } from '@testing-library/react'
import { useState } from 'react'
import { KAPPA } from '@/server/seeds/entity-ids'
import { renderApp } from '@/test/render-app'
import type { WorkspaceSection } from '@/web/features/compliance/review-sections'
import { WorkspacePage } from '@/web/features/compliance/workspace/workspace-page'

/** The page as its route shows it: the open sheet in the address, changed by the page. */
function Workspace({ appId, section }: { appId: string; section: WorkspaceSection }) {
  const [sheet, setSheet] = useState<string>()

  return <WorkspacePage appId={appId} section={section} sheet={sheet} onSheet={setSheet} />
}

/** A case open in the review workspace, for the `setup()` of each test file about a part of it. */
export function setupCase(appId = KAPPA, section: WorkspaceSection = 'company') {
  const { user, container } = renderApp(<Workspace appId={appId} section={section} />)

  const nav = async () => within(await screen.findByRole('navigation', { name: 'Review sections' }))
  const fields = async () => within(await screen.findByRole('list', { name: 'Fields' }))
  const checkOf = async (label: string) => within(await screen.findByRole('group', { name: `Check ${label}` }))
  const decision = async () => within(await screen.findByRole('region', { name: 'Decision' }))

  return { user, container, nav, fields, checkOf, decision }
}
