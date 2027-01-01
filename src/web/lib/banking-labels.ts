import type { AccountPurpose, Rail, SubAccountPurpose, TransactionType } from '@/contract'

// The words for banking's codes, one list per set: a code without a label fails the typecheck. Roles and the kinds of
// request have theirs in src/domain/banking, whose own sentences say them too.

export const TRANSACTION_TYPE_LABEL: Record<TransactionType, string> = {
  payment_out: 'Payment out',
  payment_in: 'Payment in',
  fx_sell: 'FX sell',
  fx_buy: 'FX buy',
  internal_transfer: 'Internal transfer',
  fee: 'Fee',
}

export const RAIL_LABEL: Record<Rail, string> = {
  faster_payments: 'Faster Payments',
  sepa_credit_transfer: 'SEPA Credit Transfer',
  swift: 'SWIFT',
}

export const ACCOUNT_PURPOSE_LABEL: Record<AccountPurpose, string> = {
  supplier_payments: 'Paying suppliers',
  staff_salaries: 'Paying staff salaries',
  client_money: 'Holding client money',
  treasury_and_reserves: 'Treasury and reserves',
  other: 'Something else',
}

export const SUB_ACCOUNT_PURPOSE_LABEL: Record<SubAccountPurpose, string> = {
  client_funds: 'Client funds',
  subsidiary: 'Subsidiary',
  payroll: 'Payroll',
  treasury: 'Treasury',
  other: 'Other',
}
