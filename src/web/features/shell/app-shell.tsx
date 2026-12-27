import { useQuery } from '@tanstack/react-query'
import { useRouteContext } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { entitiesQuery } from '@/web/api/entities'
import { queueQuery, requestsQuery } from '@/web/features/compliance'
import { cardOf } from './card-of'
import { useRouteMeta } from './route-meta'
import { Shell } from './shell-frame'
import type { ShellEntity } from './static-shell'
import { breadcrumbFor, consoleBreadcrumb } from './top-bar/crumbs'

interface AppShellProps {
  entity?: ShellEntity
  /** A page no route names, as the 404 and 403 pages show wherever the address led. */
  title?: string
  children: ReactNode
}

function ClientShell({ entity: layoutEntity, title: pageTitle, children }: AppShellProps) {
  const { title: routeTitle, trail, parent, entity: pageEntity } = useRouteMeta()
  const title = pageTitle ?? routeTitle
  const { data: entities } = useQuery(entitiesQuery())
  const entity = layoutEntity ?? pageEntity
  const card = cardOf(entity, entity?.id, entities)

  return (
    <Shell
      entity={entity}
      entityId={entity?.id}
      card={card}
      crumbs={breadcrumbFor(entity, title, trail, parent)}
      trail={trail}
    >
      {children}
    </Shell>
  )
}

/** The Compliance console's shell, for Ledgerline staff (spec: Compliance shell). */
function ConsoleShell({ title: pageTitle, children }: { title?: string; children: ReactNode }) {
  const { title: routeTitle, parent, fillsPanel } = useRouteMeta()
  // Watched so the sidebar's counts follow a claim and a decided request.
  useQuery(queueQuery())
  useQuery(requestsQuery())

  return (
    <Shell inConsole crumbs={consoleBreadcrumb(pageTitle ?? routeTitle, parent)} fillsPanel={fillsPanel && !pageTitle}>
      {children}
    </Shell>
  )
}

/** The shell of whoever is signed in: the client app's, or the Compliance console's for Ledgerline staff. */
export function AppShell({ entity, title, children }: AppShellProps) {
  const { side } = useRouteContext({ from: '__root__' })
  if (side === 'compliance') return <ConsoleShell title={title}>{children}</ConsoleShell>

  return (
    <ClientShell entity={entity} title={title}>
      {children}
    </ClientShell>
  )
}
