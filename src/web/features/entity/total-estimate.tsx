import { useQuery } from '@tanstack/react-query'
import { Currency, type Balance } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { entityAccountsQuery } from '@/web/api/entities'
import { Skeleton } from '@/web/components/skeleton'
import { formatAmount } from '@/web/lib/money'

export const TotalSkeleton = () => <Skeleton className="inline-block h-2.5 w-24 align-middle" />

interface TotalProps {
  accounts: { balances: Balance[] }[]
  display: Currency
}

/** What every account holds together, in the chosen currency. */
export function Total({ accounts, display }: TotalProps) {
  const total = balanceEstimate(
    accounts.flatMap((account) => account.balances),
    display,
  )

  return <span className="font-medium text-ink tabular-nums">{`${formatAmount(total, display)} ${display}`}</span>
}

/** The total across accounts, in the chosen currency; a bar of its width while the accounts load. */
export function TotalEstimate({ entityId, display }: { entityId: string; display: Currency }) {
  const { data: accounts } = useQuery(entityAccountsQuery(entityId))
  if (!accounts) return <TotalSkeleton />

  return <Total accounts={accounts} display={display} />
}
