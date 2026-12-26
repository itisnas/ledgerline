import { useQuery } from '@tanstack/react-query'
import { useLocation, useParams, useRouteContext, useRouter, useRouterState } from '@tanstack/react-router'
import { createElement, useRef, type MouseEvent, type ReactNode } from 'react'
import { TooltipProvider } from '@/web/components/tooltip'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { useRouteMeta, type Crumb } from './route-meta'
import type { Entity } from '@/contract'
import { entitiesQuery, useCachedEntities } from '@/web/api/entities'
import { isApplication } from '@/domain/onboarding/applications'
import { HOME, rememberedSide, useCachedMe } from '@/web/api/session'
import { plural } from '@/web/lib/format'
import type { ShellEntity } from './static-shell'
import { CachedEntityAccess } from '@/web/components/access'
import { ActionBarHost } from '@/web/components/action-bar'
import { SiteFooter } from '@/web/components/site-footer'
import { Sidebar, type Card } from './sidebar'
import { breadcrumbFor, consoleBreadcrumb, tabTitlePartsOf } from './breadcrumb'
import type { Trail } from './nav-items'
import { TopBar } from './top-bar'
import { useSidebar } from './use-sidebar'
import { cn } from '@/web/lib/utils'
import { buttonVariants } from '@/web/components/button-variants'
import { useTabTitle } from '@/web/lib/tab-title'
import { queueQuery } from '@/web/features/compliance'

type ShellProps = {
  /** The Compliance console's shell: its own sidebar and an internal top bar. */
  inConsole?: boolean
  entity?: ShellEntity
  /** The entity's id on its own: while it loads, the address gives the id before its details arrive. */
  entityId?: string
  card?: Card
  crumbs: Crumb[]
  trail?: Trail
  fillsPanel?: boolean
  /**
   * The loading shell, which the real one replaces: its main area is marked busy, and the card, Demo and
   * avatar only show (with the signed-in name, once known), as anything opened in them would close.
   */
  loading?: { name?: string }
  children?: ReactNode
}

function Shell({ inConsole, entity, entityId, card, crumbs, trail, fillsPanel, loading, children }: ShellProps) {
  const sidebar = useSidebar()
  const main = useRef<HTMLElement>(null)
  // Focus moves by hand: following the hash would add a history entry, so Back would take two presses.
  const skipToContent = (event: MouseEvent) => {
    event.preventDefault()
    main.current?.focus()
  }
  // The loading shell's crumbs are empty, so the tab keeps the last page's title until the next one is known.
  useTabTitle(loading ? undefined : tabTitlePartsOf(crumbs))
  const renderSidebar = (onNavigate?: () => void) => (
    <Sidebar
      inConsole={inConsole}
      entityId={entityId}
      card={card}
      still={loading !== undefined}
      rail={sidebar.mode === 'rail'}
      trail={trail}
      onNavigate={onNavigate}
    />
  )

  return (
    <TooltipProvider delay={300}>
      {/* The first Tab stop: past the sidebar and top bar's dozen or more, to the page itself. */}
      <a
        href="#content"
        onClick={skipToContent}
        className={buttonVariants({ variant: 'secondary', className: 'skip-link' })}
      >
        Skip to content
      </a>
      <div className="app-frame">
        {sidebar.mode === 'sheet' ? (
          <Sheet open={sidebar.expanded} onOpenChange={sidebar.setSheet}>
            <SheetContent side="left" showCloseButton={false} className="bg-frame data-[side=left]:w-60">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              {renderSidebar(() => sidebar.setSheet(false))}
            </SheetContent>
          </Sheet>
        ) : (
          renderSidebar()
        )}
        {/* With the sidebar collapsed, the page keeps its full width and its content and footer clear the floating rail
            (it sits below the top bar). A page that fills the panel clears it itself, by the sidebar mode named here. */}
        <div
          id="page"
          data-sidebar={sidebar.mode}
          className={cn('app-panel', sidebar.mode === 'rail' && !fillsPanel && '[&>:is(main,footer)]:ps-23')}
        >
          <TopBar inConsole={inConsole} crumbs={crumbs} entity={entity} still={loading} sidebar={sidebar} />
          <ActionBarHost>
            <main
              ref={main}
              id="content"
              tabIndex={-1}
              aria-busy={loading ? true : undefined}
              aria-label={loading ? 'Loading Ledgerline' : undefined}
              className={cn('flex w-full flex-1 flex-col outline-none', !fillsPanel && 'mx-auto max-w-360 gap-6 p-6')}
            >
              {children}
            </main>
            {!fillsPanel && <SiteFooter />}
          </ActionBarHost>
        </div>
      </div>
    </TooltipProvider>
  )
}

/** "14 entities", or "1 application" while none is live yet (first-time board). */
function entitiesCaption(entities: Entity[]) {
  const count = entities.length
  if (entities.every(isApplication)) return plural(count, 'application')

  return `${count} ${count === 1 ? 'entity' : 'entities'}`
}

/**
 * The entity card from what's known: the entity's name and role, nothing while only its id is, or across all of them,
 * how many.
 */
function cardOf(
  entity: ShellEntity | undefined,
  entityId: string | undefined,
  entities: Entity[] | undefined,
): Card | undefined {
  if (entity) return { name: entity.name, caption: entity.role }
  if (entityId) return undefined

  // Blank until the list loads; the caption line keeps its height either way.
  return { name: 'All entities', caption: entities ? entitiesCaption(entities) : '' }
}

type AppShellProps = {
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
  // Watched so the sidebar's Applications count follows a claim.
  useQuery(queueQuery())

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

/**
 * The page being opened, from its route: its nav item (trail), and its own loading view, e.g. a section's title and
 * save bar.
 */
function usePage() {
  const router = useRouter()
  const pageId = useRouterState({ select: (state) => state.matches.at(-1)?.routeId })
  if (!pageId) return undefined

  return router.routesById[pageId]
}

/** The opening page's own loading view, e.g. a section's title and save bar, if it has one. */
export function PageLoading() {
  const page = usePage()
  if (!page) return null

  // The root's and the entity's loading views hold this one, so drawing theirs here would never end:
  // on an address that leads nowhere, or an entity that doesn't exist, the page is the root or the entity.
  if (page.isRoot) return null

  const loading = page.options.pendingComponent
  // The starting shell holds this view, so the two refer to each other.
  // oxlint-disable-next-line no-use-before-define
  if (!loading || loading === StartingShell) return null

  return createElement(loading)
}

/**
 * The shell while a page loads: on a refresh, or opening an entity whose code or data isn't here yet.
 * What needs no API draws at once (logo, nav, bell, theme toggle, footer), and so does what's already
 * cached; the rest (entity card, avatar) holds its place until it arrives. Nothing of the shell's own opens.
 */
export function StartingShell() {
  const { entityId } = useParams({ strict: false })
  // Read, never watched: a watcher's unmount cancels a request in flight, and the loader waiting on it fails.
  const me = useCachedMe()
  const entities = useCachedEntities()
  const entity = entities?.find((e) => e.id === entityId)
  const page = usePage()
  const pathname = useLocation({ select: (location) => location.pathname })
  // On a cold load nobody is known yet, so it draws the side last signed in here, or else the address's own.
  const addressSide = pathname.startsWith(HOME.compliance) ? 'compliance' : 'client'
  const side = me?.kind ?? rememberedSide() ?? addressSide

  return (
    <Shell
      inConsole={side === 'compliance'}
      entity={entity}
      entityId={entityId}
      card={cardOf(entity, entityId, entities)}
      crumbs={[]}
      trail={page?.options.staticData?.trail}
      fillsPanel={page?.options.staticData?.fillsPanel}
      loading={{ name: me?.name }}
    >
      <CachedEntityAccess entity={entity}>
        <PageLoading />
      </CachedEntityAccess>
    </Shell>
  )
}
