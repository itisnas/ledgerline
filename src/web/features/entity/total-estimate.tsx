import { useQuery } from '@tanstack/react-query'
import { Currency } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { entityAccountsQuery } from '@/web/api/entities'
import { Skeleton } from '@/web/components/skeleton'
import { formatAmount } from '@/web/lib/money'

export const TotalSkeleton = () => <Skeleton className="inline-block h-2.5 w-24 align-middle" />

/** The total across accounts, in the chosen currency; a bar of its width while the accounts load. */
export function TotalEstimate({ entityId, display }: { entityId: string; display: Currency }) {
  const { data: accounts } = useQuery(entityAccountsQuery(entityId))
  if (!accounts) return <TotalSkeleton />

  const total = balanceEstimate(
    accounts.flatMap((account) => account.balances),
    display,
  )

  return <span className="font-medium text-ink tabular-nums">{`${formatAmount(total, display)} ${display}`}</span>
}
