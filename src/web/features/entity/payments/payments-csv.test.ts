import { expect, it } from 'vitest'
import type { PaidTo } from '@/contract'
import { bulkPayment, singlePayment } from '@/test/payments'
import { paymentsCsv } from './payments-csv'

const ACCOUNTS = [{ id: 'vendors', name: 'Vendors' }]

const OAKFIELD: PaidTo = {
  payee: 'Oakfield Catering',
  payeeAccount: '40-22-19 11847302',
  city: 'Leicester',
  country: 'GB',
  fromCurrency: 'GBP',
  amount: 1_240_50,
  currency: 'GBP',
  reference: 'OAK-1',
}
const TOKYO: PaidTo = {
  ...OAKFIELD,
  payee: 'Sumida Print KK',
  city: 'Tokyo',
  country: 'JP',
  amount: 90_000,
  currency: 'JPY',
}

it('gives each payment a row, a batch’s own under its batch ID, with what they share from the batch', () => {
  // Arrange
  const scheduled = singlePayment({ status: 'scheduled', scheduledFor: '2026-12-20' })
  const batch = bulkPayment({ id: 'BATCH-2207', reference: 'DEC-SUPPLIERS', payments: [OAKFIELD, TOKYO] })

  // Act
  const csv = paymentsCsv([scheduled, batch], ACCOUNTS)

  // Assert
  expect(csv.split('\r\n')).toEqual([
    'ID,Batch ID,Batch reference,Payee,IBAN or account,Amount,Currency,City,Country,From account,From currency,Reference,Status,Scheduled for,Created by,Created',
    'PAY-1,,,Northwind Traders Ltd,GB33 NRTH 2045 7741 2398 76,12500.00,GBP,Manchester,GB,Vendors,GBP,NW-2291,Scheduled,2026-12-20,Sara Okafor,2026-12-14T08:22:00Z',
    '#01,BATCH-2207,DEC-SUPPLIERS,Oakfield Catering,40-22-19 11847302,1240.50,GBP,Leicester,GB,Vendors,GBP,OAK-1,Awaiting approval,,Sara Okafor,2026-12-14T08:22:00Z',
    '#02,BATCH-2207,DEC-SUPPLIERS,Sumida Print KK,40-22-19 11847302,90000,JPY,Tokyo,JP,Vendors,GBP,OAK-1,Awaiting approval,,Sara Okafor,2026-12-14T08:22:00Z',
  ])
})
