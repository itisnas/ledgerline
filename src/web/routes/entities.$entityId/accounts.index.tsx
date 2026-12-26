import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { z } from 'zod'
import { entityAccountsQuery } from '@/web/api/entities'
import { ibanRequestsQuery } from '@/web/features/entity/api'
import { AccountsPage } from '@/web/features/entity/accounts/accounts-page'

const routeApi = getRouteApi('/entities/$entityId/accounts/')

function AccountsRoute() {
  const { entityId } = routeApi.useParams()
  const { q = '' } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  // Each keystroke replaces the address, so Back leaves the page rather than undoing a letter.
  const onType = (typed: string) =>
    void navigate({ search: { q: typed || undefined }, replace: true, resetScroll: false })

  return <AccountsPage entityId={entityId} typed={q} onType={onType} />
}

// Coerced: the router reads a hand-typed `?q=789134`, digits of an IBAN, as a number.
const AccountsSearch = z.object({ q: z.coerce.string().optional().catch(undefined) })

export const Route = createFileRoute('/entities/$entityId/accounts/')({
  staticData: { title: 'Accounts' },
  validateSearch: (search) => AccountsSearch.parse(search),
  // Both start now, not when the cards mount; neither is awaited, so the page draws its frames at once.
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(entityAccountsQuery(params.entityId))
    void context.queryClient.prefetchQuery(ibanRequestsQuery(params.entityId))
  },
  component: AccountsRoute,
})
