import type { EntityPreview } from '@/contract'

/** What every entity's banking preview shows (canvas EntityMu and EntityKappa have the same). */
export const SAMPLE_PREVIEW: EntityPreview = {
  accounts: [
    { id: 'sample-main', name: 'Main account', balances: [{ currency: 'GBP', amount: 96_200_00 }] },
    { id: 'sample-suppliers', name: 'Suppliers', balances: [{ currency: 'GBP', amount: 32_200_00 }] },
  ],
  payments: [
    { id: 'sample-1', payee: 'Supplier in Guangzhou', status: 'Completed', amount: 14_500_00, currency: 'CNY' },
    { id: 'sample-2', payee: 'Retailer in Hamburg', status: 'Awaiting approval', amount: 3_200_00, currency: 'EUR' },
    { id: 'sample-3', payee: 'Freight forwarder', status: 'Processing', amount: 1_850_00, currency: 'GBP' },
  ],
  trades: [
    { id: 'sample-1', sell: 'GBP', buy: 'CNY', rate: 9.184, bought: 91_840_00, status: 'Settled' },
    { id: 'sample-2', sell: 'EUR', buy: 'GBP', rate: 0.845, bought: 4_225_00, status: 'Pending' },
    { id: 'sample-3', sell: 'GBP', buy: 'AED', rate: 4.671, bought: 23_355_00, status: 'Settled' },
  ],
  transactions: [
    {
      id: 'sample-1',
      description: 'Retailer in Hamburg',
      type: 'Payment in',
      account: 'Main account',
      reference: 'INV-0012',
      amount: 18_500_00,
      currency: 'EUR',
    },
    {
      id: 'sample-2',
      description: 'Supplier in Guangzhou',
      type: 'Payment out',
      account: 'Suppliers',
      reference: 'PO-1184',
      amount: -14_500_00,
      currency: 'CNY',
    },
    {
      id: 'sample-3',
      description: 'Transfer to Suppliers',
      type: 'Internal transfer',
      account: 'Main account',
      reference: 'December float',
      amount: -5_000_00,
      currency: 'GBP',
    },
    {
      id: 'sample-4',
      description: 'Monthly account fee',
      type: 'Fee',
      account: 'Main account',
      reference: 'FEE-2026-11',
      amount: -25_00,
      currency: 'GBP',
    },
  ],
}
