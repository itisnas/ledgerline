import { useSuspenseQueries, useSuspenseQuery } from '@tanstack/react-query'
import { Currency, InternalTransfer, type AccountListing, type Entity } from '@/contract'
import { access, MAKE_PAYMENTS } from '@/domain/banking/access'
import { amountIn, transferProblem, transferRelatives } from '@/domain/banking/transfers'
import type { FieldProblem } from '@/domain/field-problem'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { formatAmount } from '@/web/lib/money'
import { bandOf } from '../account-bands'

/** An account a transfer could use, and why the user can't pay into it, if they can't. */
export type Choice = { entity: Entity; account: AccountListing; band: string; refused?: string }

/** Everything the form offers: the open entity's accounts, and its parent's or its sub-accounts'. */
export type Family = { entity: Entity; own: Choice[]; related: Choice[] }

function choicesOf(entity: Entity, accounts: AccountListing[]): Choice[] {
  const answer = access(entity, MAKE_PAYMENTS)
  const refused = answer.kind === 'allowed' ? undefined : answer.reason

  return accounts.map((account, index) => ({ entity, account, band: bandOf(index), refused }))
}

/** The accounts the open entity can transfer between. */
export function useFamily(entityId: string): Family {
  const { data: entities } = useSuspenseQuery(entitiesQuery())
  const entity = entities.find((candidate) => candidate.id === entityId)
  if (!entity) throw new Error(`${entityId} isn't one of the user's entities`)

  const holders = [entity, ...transferRelatives(entity, entities)]
  const lists = useSuspenseQueries({ queries: holders.map((holder) => entityAccountsQuery(holder.id)) })
  const [own = [], ...related] = lists.map(({ data }, index) => choicesOf(holders[index], data))

  return { entity, own, related: related.flat() }
}

/** The answers as the form holds them: an amount as typed, and nowhere to send it at first. */
type TransferDraft = Omit<InternalTransfer, 'amount'> & { amount: string }

export const byId = (choices: Choice[], accountId: string | undefined) =>
  choices.find(({ account }) => account.id === accountId)

/** A transfer that passed its checks, with its two ends. */
export type ReadyTransfer = { transfer: InternalTransfer; from: Choice; to: Choice }

/** What the answers come to: a transfer ready to send, or what is wrong with them. */
type DraftResult = { problems: FieldProblem<string>[]; ready?: ReadyTransfer }

/** The transfer the answers describe and its two ends, or what is wrong with them: the server's own rules. */
export function readDraft(draft: TransferDraft, choices: Choice[]): DraftResult {
  const transfer = InternalTransfer.safeParse({ ...draft, amount: amountIn(draft.amount, draft.currency) })
  if (!transfer.success) {
    const problems = transfer.error.issues.map((issue) => ({ field: String(issue.path[0]), message: issue.message }))

    return { problems }
  }

  const from = byId(choices, draft.fromAccountId)
  const to = byId(choices, draft.toAccountId)
  if (!from || !to) throw new Error('A transfer names an account the form doesn’t offer')

  const problem = transferProblem(transfer.data, from, to)

  return problem ? { problems: [problem] } : { problems: [], ready: { transfer: transfer.data, from, to } }
}

export const ibanEnd = (account: AccountListing) => `…${account.iban.slice(-7)}`

export const balanceIn = (account: AccountListing, currency: Currency) =>
  account.balances.find((balance) => balance.currency === currency)?.amount ?? 0

export const moneyText = (amount: number, currency: Currency) => `${formatAmount(amount, currency)} ${currency}`
