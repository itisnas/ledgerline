import type { BulkPayment, SinglePayment } from '@/contract'

/** What every test payment has, single or bulk. */
const RECORD = {
  entityId: 'acme',
  accountId: 'vendors',
  reference: 'NW-2291',
  status: 'Awaiting approval',
  amount: 12_500_00,
  currency: 'GBP',
  createdBy: { id: 'u-sara', name: 'Sara Okafor' },
  createdAt: '2026-12-14T08:22:00Z',
  updatedAt: '2026-12-14T08:22:00Z',
} as const

/** A payment to Northwind that Sara made, with what the test is about in its place. */
export const singlePayment = (about: Partial<SinglePayment> = {}): SinglePayment => ({
  ...RECORD,
  id: 'PAY-1',
  kind: 'Single',
  payee: 'Northwind Traders Ltd',
  payeeAccount: 'GB33 NRTH 2045 7741 2398 76',
  city: 'Manchester',
  country: 'UK',
  fromCurrency: 'GBP',
  ...about,
})

/** A bulk batch Sara uploaded, with what the test is about in its place. */
export const bulkPayment = (about: Partial<BulkPayment> = {}): BulkPayment => ({
  ...RECORD,
  id: 'BATCH-1',
  kind: 'Bulk',
  payee: 'December suppliers',
  payments: [],
  ...about,
})
