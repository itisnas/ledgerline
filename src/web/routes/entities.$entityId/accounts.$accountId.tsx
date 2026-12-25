import { createFileRoute, getRouteApi, linkOptions } from '@tanstack/react-router'
import { entityAccountsQuery } from '@/web/api/entities'
import { AccountDetail } from '@/web/features/entity/account-detail'
import { accountOf, transactionsQuery } from '@/web/features/entity/api'
import type { PageMeta } from '@/web/features/shell/route-meta'

const routeApi = getRouteApi('/entities/$entityId/accounts/$accountId')

function AccountRoute() {
  const { entityId, accountId } = routeApi.useParams()

  return <AccountDetail entityId={entityId} accountId={accountId} />
}

export const Route = createFileRoute('/entities/$entityId/accounts/$accountId')({
  staticData: { title: 'Account' },
  // The account names the page, so its breadcrumb and heading are right in the first frame; the ledger streams in.
  loader: async ({ context, params }): Promise<PageMeta> => {
    void context.queryClient.prefetchQuery(transactionsQuery(params.entityId))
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
