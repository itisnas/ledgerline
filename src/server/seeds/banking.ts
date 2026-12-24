import type { Account, Payment, Trade } from '@/contract'
import { ukIban } from '@/domain/banking/account-details'

/**
 * Acme's accounts (canvas EntityDash). Each holds its other currencies first, and the pounds that bring its estimate
 * at mid rates to the canvas's figure: Vendors 1,245,987.50, Contractors 842,350.00 and Clients 2,015,234.20 GBP.
 */
export const SEED_ACCOUNTS: Account[] = [
  {
    id: 'acc-56789012',
    entityId: 'acme',
    name: 'Vendors',
    iban: ukIban(56789012),
    currency: 'GBP',
    balances: [
      { currency: 'GBP', amount: 973_698_16 },
      { currency: 'EUR', amount: 184_250_00 },
      { currency: 'USD', amount: 96_400_00 },
      { currency: 'SGD', amount: 42_800_00 },
      { currency: 'CHF', amount: 18_650_00 },
    ],
  },
  {
    id: 'acc-56789134',
    entityId: 'acme',
    name: 'Contractors',
    iban: ukIban(56789134),
    currency: 'GBP',
    balances: [
      { currency: 'GBP', amount: 615_248_26 },
      { currency: 'EUR', amount: 120_400_00 },
      { currency: 'USD', amount: 64_250_00 },
      { currency: 'SEK', amount: 410_000_00 },
      { currency: 'JPY', amount: 4_800_000 },
      { currency: 'CHF', amount: 22_100_00 },
    ],
  },
  {
    id: 'acc-56789256',
    entityId: 'acme',
    name: 'Clients',
    iban: ukIban(56789256),
    currency: 'GBP',
    balances: [
      { currency: 'GBP', amount: 1_363_515_69 },
      { currency: 'EUR', amount: 312_500_00 },
      { currency: 'USD', amount: 240_750_00 },
      { currency: 'JPY', amount: 12_500_000 },
      { currency: 'CHF', amount: 45_300_00 },
      { currency: 'SEK', amount: 820_000_00 },
      { currency: 'AUD', amount: 64_900_00 },
    ],
  },
]

/**
 * Acme's recent payments (canvas EntityDash), plus the older ones still waiting for approval that make up the
 * banner's "3 payments and 1 bulk batch". Slice 5.1 brings the rest of the spec's 26.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_PAYMENTS: Payment[] = [
  { id: 'PAY-10477', entityId: 'acme', kind: 'Single', payee: 'Marlow & Finch LLP', status: 'Failed', amount: 1_200_00, currency: 'GBP', updatedAt: '2026-12-14T09:41:00Z' },
  { id: 'PAY-10482', entityId: 'acme', kind: 'Single', payee: 'Northwind Traders Ltd', status: 'Awaiting approval', amount: 12_500_00, currency: 'GBP', updatedAt: '2026-12-14T08:22:00Z' },
  { id: 'PAY-10481', entityId: 'acme', kind: 'Single', payee: 'Corvo Logistics GmbH', status: 'Awaiting approval', amount: 2_100_00, currency: 'EUR', updatedAt: '2026-12-14T08:10:00Z' },
  { id: 'PAY-10479', entityId: 'acme', kind: 'Single', payee: 'Bluefin Software Inc', status: 'Processing', amount: 4_750_00, currency: 'USD', updatedAt: '2026-12-13T17:20:00Z' },
  { id: 'PAY-10476', entityId: 'acme', kind: 'Single', payee: 'Straits Marine Pte Ltd', status: 'Sent', amount: 5_420_00, currency: 'SGD', updatedAt: '2026-12-13T15:05:00Z' },
  { id: 'PAY-10474', entityId: 'acme', kind: 'Single', payee: 'Halden Print Ltd', status: 'Awaiting approval', amount: 880_00, currency: 'GBP', updatedAt: '2026-12-12T11:30:00Z' },
  { id: 'BATCH-2207', entityId: 'acme', kind: 'Bulk', payee: 'December contractors', status: 'Awaiting approval', amount: 48_600_00, currency: 'GBP', updatedAt: '2026-12-12T09:00:00Z' },
]

/** Acme's recent trades (canvas EntityDash); TRD-5521 is the one Recent activity says settled. */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_TRADES: Trade[] = [
  { id: 'TRD-5521', entityId: 'acme', sell: 'GBP', buy: 'USD', rate: 1.2716, bought: 63_580_00, status: 'Settled', bookedAt: '2026-12-14T08:05:00Z' },
  { id: 'TRD-5520', entityId: 'acme', sell: 'GBP', buy: 'EUR', rate: 1.1842, bought: 29_605_00, status: 'Pending', bookedAt: '2026-12-13T16:30:00Z' },
  { id: 'TRD-5518', entityId: 'acme', sell: 'USD', buy: 'JPY', rate: 152.38, bought: 1_523_800, status: 'Settled', bookedAt: '2026-12-13T11:10:00Z' },
  { id: 'TRD-5517', entityId: 'acme', sell: 'EUR', buy: 'CHF', rate: 0.9361, bought: 14_041_50, status: 'Pending', bookedAt: '2026-12-12T15:45:00Z' },
  { id: 'TRD-5515', entityId: 'acme', sell: 'GBP', buy: 'SEK', rate: 13.214, bought: 264_280_00, status: 'Settled', bookedAt: '2026-12-12T10:20:00Z' },
]
