import {
  PROBLEM_CODE,
  TRANSACTION_TYPE,
  type Account,
  type Balance,
  type Currency,
  type Entity,
  type InternalTransfer,
  type Transaction,
} from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { access, MAKE_PAYMENTS } from './access'
import { decimalsOf } from './balances'

type Relative = Pick<Entity, 'id' | 'name' | 'parentId'>

/** One end of a transfer: an account and the entity that holds it. */
export type Side = { entity: Relative; account: Account }

/** One entity, or a parent and its sub-account; two sub-accounts of one parent aren't (spec: glossary). */
export const inSameFamily = (one: Relative, other: Relative) =>
  one.id === other.id || one.parentId === other.id || other.parentId === one.id

/** The other entities one can transfer to or from. An inactive one's actions aren't offered, so neither is it. */
export const transferRelatives = (entity: Relative, others: Entity[]) =>
  others.filter(
    (other) => other.id !== entity.id && inSameFamily(entity, other) && access(other, MAKE_PAYMENTS).kind !== 'hidden',
  )

/** Why a transfer is refused, as the API's code. */
export type TransferRefusal =
  | typeof PROBLEM_CODE.transfer_to_same_account
  | typeof PROBLEM_CODE.transfer_outside_family
  | typeof PROBLEM_CODE.currency_not_held
  | typeof PROBLEM_CODE.insufficient_funds

type TransferProblem = FieldProblem<'toAccountId' | 'currency' | 'amount'> & { code: TransferRefusal }

/** What stops a transfer, if anything. Pending payments don't hold money back: Available is the most it can move. */
export function transferProblem(
  { currency, amount }: InternalTransfer,
  from: Side,
  to: Side,
): TransferProblem | undefined {
  if (from.account.id === to.account.id) {
    return {
      code: PROBLEM_CODE.transfer_to_same_account,
      field: 'toAccountId',
      message: 'Choose a different account to transfer to',
    }
  }
  if (!inSameFamily(from.entity, to.entity)) {
    return {
      code: PROBLEM_CODE.transfer_outside_family,
      field: 'toAccountId',
      message: 'Choose an account in this entity, its parent or its sub-accounts',
    }
  }

  const held = from.account.balances.find((balance) => balance.currency === currency)
  if (!held) {
    return {
      code: PROBLEM_CODE.currency_not_held,
      field: 'currency',
      message: `${from.account.name} doesn’t hold ${currency}`,
    }
  }
  if (amount > held.amount) {
    return {
      code: PROBLEM_CODE.insufficient_funds,
      field: 'amount',
      message: `That’s more than ${from.account.name} has available`,
    }
  }

  return undefined
}

/** The balances with an amount added, or taken when negative. A currency not held yet opens a balance of its own. */
function withAdded(balances: Balance[], currency: Currency, amount: number): Balance[] {
  if (!balances.some((balance) => balance.currency === currency)) return [...balances, { currency, amount }]

  return balances.map((balance) =>
    balance.currency === currency ? { ...balance, amount: balance.amount + amount } : balance,
  )
}

/** The account once an amount has arrived, or left when negative. */
export const credited = (account: Account, currency: Currency, amount: number): Account => ({
  ...account,
  balances: withAdded(account.balances, currency, amount),
})

/** Both accounts once the money has moved: the sender, then the receiver. */
export function afterTransfer({ currency, amount }: InternalTransfer, from: Account, to: Account): [Account, Account] {
  return [credited(from, currency, -amount), credited(to, currency, amount)]
}

/** How a line names the other end: its account in the same entity, its entity when it's another's. */
const otherEnd = (own: Side, other: Side) =>
  own.entity.id === other.entity.id ? other.account.name : other.entity.name

/** What each ledger line is given when the transfer is made. */
export type Made = { id: string; at: string }

const lineOn = ({ entity, account }: Side, { currency, reference }: InternalTransfer, { id, at }: Made) => ({
  id,
  entityId: entity.id,
  accountId: account.id,
  at,
  type: TRANSACTION_TYPE.internal_transfer,
  reference,
  currency,
})

/** The transfer in the sending account's ledger. */
export const sentLine = (transfer: InternalTransfer, from: Side, to: Side, made: Made): Transaction => ({
  ...lineOn(from, transfer, made),
  description: `Transfer to ${otherEnd(from, to)}`,
  amount: -transfer.amount,
})

/** The transfer in the receiving account's ledger. */
export const receivedLine = (transfer: InternalTransfer, from: Side, to: Side, made: Made): Transaction => ({
  ...lineOn(to, transfer, made),
  description: `Transfer from ${otherEnd(to, from)}`,
  amount: transfer.amount,
})

// Digits, plain or grouped in threes by commas, then any decimals: "25000", "25,000.00".
const AMOUNT = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d+))?$/

/**
 * An amount as someone types it, in the currency's minor units; undefined when it isn't one, has more decimals than the
 * currency does, or is too large to hold exactly. Joined as digits, never multiplied, so nothing rounds.
 */
export function amountIn(typed: string, currency: Currency) {
  const match = AMOUNT.exec(typed.trim())
  if (!match) return undefined

  const [, whole = '', decimals = ''] = match
  const places = decimalsOf(currency)
  if (decimals.length > places) return undefined

  const minor = Number(whole.replaceAll(',', '') + decimals.padEnd(places, '0'))

  return Number.isSafeInteger(minor) ? minor : undefined
}
