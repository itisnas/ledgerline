import { useLocation, useParams, useRouter, useRouterState } from '@tanstack/react-router'
import { createElement } from 'react'
import { useCachedEntities } from '@/web/api/entities'
import { HOME, rememberedSide, useCachedMe } from '@/web/api/session'
import { CachedEntityAccess } from '@/web/components/access'
import { cardOf } from './card-of'
import { PreviewBanner } from './preview-banner'
import { Shell } from './shell-frame'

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
      <PreviewBanner entity={entity} />
      <CachedEntityAccess entity={entity}>
        <PageLoading />
      </CachedEntityAccess>
    </Shell>
  )
}
