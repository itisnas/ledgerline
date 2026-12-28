import { createFileRoute, getRouteApi, linkOptions } from '@tanstack/react-router'
import { z } from 'zod'
import { entityAccountsQuery } from '@/web/api/entities'
import { AccountDetail } from '@/web/features/entity/account-detail/account-detail'
import { accountOf, latestTransactionsQuery } from '@/web/features/entity/api'
import { DEFAULT_DETAILS, DetailsTab } from '@/web/features/entity/account-detail/details-tab'
import type { PageMeta } from '@/web/features/shell/route-meta'

const routeApi = getRouteApi('/entities/$entityId/accounts/$accountId')

function AccountRoute() {
  const { entityId, accountId } = routeApi.useParams()
  const { details: detailsTab = DEFAULT_DETAILS } = routeApi.useSearch()
  const navigate = routeApi.useNavigate()

  // Replaced, not added, so Back leaves the account rather than undoing a tab; and the page stays where it is.
  const onDetailsTab = (chosen: DetailsTab) =>
    void navigate({ search: { details: chosen }, replace: true, resetScroll: false })

  return <AccountDetail entityId={entityId} accountId={accountId} detailsTab={detailsTab} onDetailsTab={onDetailsTab} />
}

const AccountSearch = z.object({ details: DetailsTab.optional().catch(undefined) })

export const Route = createFileRoute('/entities/$entityId/accounts/$accountId')({
  staticData: { title: 'Account' },
  validateSearch: (search) => AccountSearch.parse(search),
  // The account names the page, so its breadcrumb and heading are right in the first frame; its latest lines stream in.
  loader: async ({ context, params }): Promise<PageMeta> => {
    void context.queryClient.prefetchQuery(latestTransactionsQuery(params.entityId, params.accountId))
    const accounts = await context.queryClient.ensureQueryData(entityAccountsQuery(params.entityId))
    const account = accountOf(accounts, params.accountId)

    return {
      title: account.name,
      parent: {
        label: 'Accounts',
        link: linkOptions({ to: '/entities/$entityId/accounts', params: { entityId: params.entityId } }),
      },
    }
  },
  component: AccountRoute,
})
