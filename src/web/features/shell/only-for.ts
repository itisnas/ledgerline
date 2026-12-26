import { notFound, redirect } from '@tanstack/react-router'
import type { UserKind } from '@/contract'
import { HOME } from '@/web/api/session'

const NO_ACCESS = 'no access'

type Opening = { context: { side?: UserKind }; location: { pathname: string } }

/**
 * A layout's `beforeLoad` that keeps its pages to one side of the app: the client's, or Ledgerline staff's console.
 * The other side gets the 403 page before any loader asks for data; staff who open `/` get the console instead.
 */
export function onlyFor(side: UserKind) {
  return ({ context, location }: Opening) => {
    if (context.side === side) return
    if (context.side === 'compliance' && location.pathname === HOME.client) throw redirect({ to: HOME.compliance })

    // The router's one way to stop a route and keep its address; the root's not-found view tells the two apart.
    throw notFound({ data: NO_ACCESS })
  }
}

export const isNoAccess = (data: unknown) => data === NO_ACCESS
