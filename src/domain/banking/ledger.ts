import type { Transaction } from '@/contract'

/** One account's lines of its entity's ledger: the account page lists them, and the account list counts them. */
export const ledgerOf = (transactions: Transaction[], accountId: string) =>
  transactions.filter((transaction) => transaction.accountId === accountId)
