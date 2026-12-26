import { screen, within } from '@testing-library/react'
import { useState } from 'react'
import { KAPPA } from '@/server/seeds/entity-ids'
import { renderApp } from '@/test/render-app'
import type { WorkspaceSection } from '@/web/features/compliance/review-sections'
import { WorkspacePage } from '@/web/features/compliance/workspace/workspace-page'

/** The page as its route shows it: the open sheet in the address, changed by the page. */
export function Workspace({ appId, section }: { appId: string; section: WorkspaceSection }) {
  const [sheet, setSheet] = useState<string>()

  return <WorkspacePage appId={appId} section={section} sheet={sheet} onSheet={setSheet} />
}

export const renderCase = (appId = KAPPA, section: WorkspaceSection = 'company') =>
  renderApp(<Workspace appId={appId} section={section} />)

export const fields = async () => within(await screen.findByRole('list', { name: 'Fields' }))
export const checkOf = async (label: string) => within(await screen.findByRole('group', { name: `Check ${label}` }))
