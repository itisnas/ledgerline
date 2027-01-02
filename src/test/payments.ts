import type { BankDetails, BulkPayment, SinglePayment } from '@/contract'

/** What every test payment has, single or bulk. */
const RECORD = {
  entityId: 'acme',
  accountId: 'vendors',
  reference: 'NW-2291',
  status: 'awaiting_approval',
  amount: 12_500_00,
  currency: 'GBP',
  createdBy: { id: 'u-sara', name: 'Sara Okafor' },
  createdAt: '2026-12-14T08:22:00Z',
  updatedAt: '2026-12-14T08:22:00Z',
} as const

/** A payment to Northwind that Sara made, with what the test is about in its place. */
export const singlePayment = (about: Partial<SinglePayment & BankDetails> = {}): SinglePayment & BankDetails => ({
  ...RECORD,
  id: 'PAY-1',
  kind: 'single',
  payee: 'Northwind Traders Ltd',
  payeeAccount: 'GB33 NRTH 2045 7741 2398 76',
  city: 'Manchester',
  country: 'GB',
  fromCurrency: 'GBP',
  payeeBank: 'Northbank plc',
  payeeBic: 'NRTHGB2M',
  ...about,
})

/** A bulk batch Sara uploaded, with what the test is about in its place. */
export const bulkPayment = (about: Partial<BulkPayment> = {}): BulkPayment => ({
  ...RECORD,
  id: 'BATCH-1',
  kind: 'bulk',
  payee: 'December suppliers',
  payments: [],
  ...about,
})
