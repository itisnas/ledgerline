import type { Account, Payment, Trade, Transaction, VirtualIbanRequest } from '@/contract'
import { ukIban } from '@/domain/banking/account-details'
import {
  BETA_OPERATIONS,
  BETA_PAYROLL,
  CLIENTS,
  CONTRACTORS,
  DELTA_MAIN,
  EPSILON_CLIENT_MONEY,
  EPSILON_OPERATING,
  EPSILON_SAFEGUARDING,
  ETA_MAIN,
  GAMMA_CLIENT_FUNDS,
  GAMMA_OPERATING,
  IOTA_MAIN,
  THETA_MAIN,
  VENDORS,
  ZETA_DISTRIBUTIONS,
  ZETA_HOLDINGS,
} from './account-ids'
import { ACME, BETA, DELTA, EPSILON, ETA, GAMMA, IOTA, THETA, ZETA } from './entity-ids'

/**
 * Every other live or inactive entity's accounts (canvas EntityDash's variants), each worked out like Acme's: its pounds
 * bring the estimate to the canvas's figure. Theta's and the inactive entities' are empty.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
const OTHER_ACCOUNTS: Account[] = [
  { id: BETA_OPERATIONS, entityId: BETA, name: 'Operations', iban: ukIban(56790144), beneficiary: 'BETA INDUSTRIES LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 602_510_86 }, { currency: 'EUR', amount: 210_000_00 }, { currency: 'USD', amount: 96_500_00 }, { currency: 'SEK', amount: 640_000_00 }] },
  { id: BETA_PAYROLL, entityId: BETA, name: 'Payroll', iban: ukIban(56790266), beneficiary: 'BETA INDUSTRIES LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 545_233_05 }, { currency: 'EUR', amount: 48_200_00 }] },
  { id: GAMMA_OPERATING, entityId: GAMMA, name: 'Operating', iban: ukIban(56793002), beneficiary: 'GAMMA SERVICES LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 346_109_90 }, { currency: 'EUR', amount: 126_400_00 }] },
  { id: GAMMA_CLIENT_FUNDS, entityId: GAMMA, name: 'Client funds', iban: ukIban(56793124), beneficiary: 'GAMMA SERVICES LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 160_000_00 }] },
  { id: EPSILON_CLIENT_MONEY, entityId: EPSILON, name: 'Client money', iban: ukIban(56795010), beneficiary: 'EPSILON SYSTEMS LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 5_258_820_81 }, { currency: 'EUR', amount: 1_240_000_00 }, { currency: 'USD', amount: 865_300_00 }] },
  { id: EPSILON_OPERATING, entityId: EPSILON, name: 'Operating', iban: ukIban(56795121), beneficiary: 'EPSILON SYSTEMS LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 1_006_278_35 }, { currency: 'EUR', amount: 152_000_00 }] },
  { id: EPSILON_SAFEGUARDING, entityId: EPSILON, name: 'Safeguarding', iban: ukIban(56795232), beneficiary: 'EPSILON SYSTEMS LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 100_000_00 }] },
  { id: ZETA_HOLDINGS, entityId: ZETA, name: 'Holdings', iban: ukIban(56798011), beneficiary: 'ZETA HOLDINGS LP', currency: 'GBP', balances: [{ currency: 'GBP', amount: 1_852_685_05 }, { currency: 'USD', amount: 410_000_00 }, { currency: 'CHF', amount: 185_000_00 }] },
  { id: ZETA_DISTRIBUTIONS, entityId: ZETA, name: 'Distributions', iban: ukIban(56798133), beneficiary: 'ZETA HOLDINGS LP', currency: 'GBP', balances: [{ currency: 'GBP', amount: 415_250_00 }] },
  { id: THETA_MAIN, entityId: THETA, name: 'Main account', iban: ukIban(56796007), beneficiary: 'THETA GROUP LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }, { currency: 'EUR', amount: 0 }, { currency: 'USD', amount: 0 }] },
  { id: DELTA_MAIN, entityId: DELTA, name: 'Main account', iban: ukIban(56797015), beneficiary: 'DELTA SOLUTIONS LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }, { currency: 'EUR', amount: 0 }] },
  { id: ETA_MAIN, entityId: ETA, name: 'Main account', iban: ukIban(56799018), beneficiary: 'ETA ENTERPRISES LLP', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }] },
  { id: IOTA_MAIN, entityId: IOTA, name: 'Main account', iban: ukIban(56799140), beneficiary: 'IOTA INVESTMENTS LP', currency: 'GBP', balances: [{ currency: 'GBP', amount: 0 }] },
]

/**
 * Acme's accounts (canvas EntityDash). Each holds its other currencies first, and the pounds that bring its estimate
 * at mid rates to the canvas's figure: Vendors 1,245,987.50, Contractors 842,350.00 and Clients 2,015,234.20 GBP.
 */
export const SEED_ACCOUNTS: Account[] = [
  {
    id: VENDORS,
    entityId: ACME,
    name: 'Vendors',
    iban: ukIban(56789012),
    beneficiary: 'ACME CORP LTD',
    currency: 'GBP',
    balances: [
      { currency: 'GBP', amount: 973_698_16, pending: 12_500_00 },
      { currency: 'EUR', amount: 184_250_00, pending: 2_100_00 },
      { currency: 'USD', amount: 96_400_00 },
      { currency: 'CHF', amount: 18_650_00 },
      { currency: 'SEK', amount: 330_920_12 },
    ],
  },
  {
    id: CONTRACTORS,
    entityId: ACME,
    name: 'Contractors',
    iban: ukIban(56789134),
    beneficiary: 'ACME CORP LTD',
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
    id: CLIENTS,
    entityId: ACME,
    name: 'Clients',
    iban: ukIban(56789256),
    beneficiary: 'ACME CORP LTD',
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
  ...OTHER_ACCOUNTS,
]

/**
 * Acme's recent payments (canvas EntityDash), plus the older ones still waiting for approval that make up the
 * banner's "3 payments and 1 bulk batch". Slice 5.1 brings the rest of the spec's 26.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_PAYMENTS: Payment[] = [
  { id: 'PAY-10477', entityId: ACME, kind: 'Single', payee: 'Marlow & Finch LLP', status: 'Failed', amount: 1_200_00, currency: 'GBP', updatedAt: '2026-12-14T09:41:00Z' },
  { id: 'PAY-10482', entityId: ACME, kind: 'Single', payee: 'Northwind Traders Ltd', status: 'Awaiting approval', amount: 12_500_00, currency: 'GBP', updatedAt: '2026-12-14T08:22:00Z' },
  { id: 'PAY-10481', entityId: ACME, kind: 'Single', payee: 'Corvo Logistics GmbH', status: 'Awaiting approval', amount: 2_100_00, currency: 'EUR', updatedAt: '2026-12-14T08:10:00Z' },
  { id: 'PAY-10479', entityId: ACME, kind: 'Single', payee: 'Bluefin Software Inc', status: 'Processing', amount: 4_750_00, currency: 'USD', updatedAt: '2026-12-13T17:20:00Z' },
  { id: 'PAY-10476', entityId: ACME, kind: 'Single', payee: 'Straits Marine Pte Ltd', status: 'Sent', amount: 5_420_00, currency: 'SGD', updatedAt: '2026-12-13T15:05:00Z' },
  { id: 'PAY-10474', entityId: ACME, kind: 'Single', payee: 'Halden Print Ltd', status: 'Awaiting approval', amount: 880_00, currency: 'GBP', updatedAt: '2026-12-12T11:30:00Z' },
  { id: 'BATCH-2207', entityId: ACME, kind: 'Bulk', payee: 'December contractors', status: 'Awaiting approval', amount: 48_600_00, currency: 'GBP', updatedAt: '2026-12-12T09:00:00Z' },
  // Approved and not yet sent: Vendors' pending GBP and EUR (canvas AccountDetail).
  { id: 'PAY-10471', entityId: ACME, kind: 'Single', payee: 'Kestrel Freight Ltd', status: 'Approved', amount: 12_500_00, currency: 'GBP', updatedAt: '2026-12-11T16:30:00Z' },
  { id: 'PAY-10470', entityId: ACME, kind: 'Single', payee: 'Brandt Verpackung GmbH', status: 'Approved', amount: 2_100_00, currency: 'EUR', updatedAt: '2026-12-11T14:15:00Z' },
  // Beta, Gamma, Epsilon, Zeta and Delta (canvas EntityDash's variants; Gamma and Zeta follow the spec's seed notes).
  { id: 'PAY-20118', entityId: BETA, kind: 'Single', payee: 'Kelso Engineering Ltd', status: 'Completed', amount: 18_400_00, currency: 'GBP', updatedAt: '2026-12-14T10:02:00Z' },
  { id: 'PAY-20117', entityId: BETA, kind: 'Single', payee: 'Ostra Metals SA', status: 'Sent', amount: 9_250_00, currency: 'EUR', updatedAt: '2026-12-13T16:40:00Z' },
  { id: 'PAY-20116', entityId: BETA, kind: 'Single', payee: 'Gamma Services', status: 'Completed', amount: 40_000_00, currency: 'GBP', updatedAt: '2026-12-13T09:15:00Z' },
  { id: 'PAY-20114', entityId: BETA, kind: 'Single', payee: 'Pinecrest Payroll', status: 'Completed', amount: 126_300_00, currency: 'GBP', updatedAt: '2026-12-12T08:00:00Z' },
  { id: 'PAY-20112', entityId: BETA, kind: 'Single', payee: 'Lindqvist AB', status: 'Processing', amount: 72_000_00, currency: 'SEK', updatedAt: '2026-12-11T14:22:00Z' },
  { id: 'PAY-20210', entityId: GAMMA, kind: 'Single', payee: 'Harbour Client Trust', status: 'Completed', amount: 12_000_00, currency: 'GBP', updatedAt: '2026-12-13T15:30:00Z' },
  { id: 'PAY-20209', entityId: GAMMA, kind: 'Single', payee: 'Vasquez & Ortega SL', status: 'Sent', amount: 8_400_00, currency: 'EUR', updatedAt: '2026-12-13T11:05:00Z' },
  { id: 'PAY-20207', entityId: GAMMA, kind: 'Single', payee: 'Beta Industries', status: 'Completed', amount: 2_500_00, currency: 'GBP', updatedAt: '2026-12-12T09:40:00Z' },
  { id: 'PAY-20205', entityId: GAMMA, kind: 'Single', payee: 'Fenwick Advisory Ltd', status: 'Completed', amount: 3_750_00, currency: 'GBP', updatedAt: '2026-12-10T16:20:00Z' },
  { id: 'PAY-20204', entityId: GAMMA, kind: 'Single', payee: 'Moreau Conseil SARL', status: 'Processing', amount: 1_980_00, currency: 'EUR', updatedAt: '2026-12-10T10:12:00Z' },
  { id: 'PAY-20330', entityId: EPSILON, kind: 'Single', payee: 'Client 40218 · Halvorsen', status: 'Completed', amount: 2_450_00, currency: 'GBP', updatedAt: '2026-12-14T11:05:00Z' },
  { id: 'PAY-20329', entityId: EPSILON, kind: 'Single', payee: 'Client 40112 · Ruiz Prado', status: 'Completed', amount: 780_00, currency: 'EUR', updatedAt: '2026-12-14T10:48:00Z' },
  { id: 'PAY-20327', entityId: EPSILON, kind: 'Single', payee: 'Client 39987 · Nakamura', status: 'Sent', amount: 1_200_00, currency: 'USD', updatedAt: '2026-12-14T09:30:00Z' },
  { id: 'PAY-20326', entityId: EPSILON, kind: 'Single', payee: 'Client 40301 · O’Neill', status: 'Processing', amount: 3_900_00, currency: 'GBP', updatedAt: '2026-12-13T18:12:00Z' },
  { id: 'PAY-20324', entityId: EPSILON, kind: 'Single', payee: 'Card scheme settlement', status: 'Completed', amount: 412_880_00, currency: 'GBP', updatedAt: '2026-12-13T06:00:00Z' },
  { id: 'PAY-20415', entityId: ZETA, kind: 'Single', payee: 'Northgate Fund Admin', status: 'Completed', amount: 24_000_00, currency: 'GBP', updatedAt: '2026-12-09T14:20:00Z' },
  { id: 'PAY-20414', entityId: ZETA, kind: 'Single', payee: 'Kestrel Partners LP', status: 'Completed', amount: 150_000_00, currency: 'USD', updatedAt: '2026-12-08T10:00:00Z' },
  { id: 'PAY-20412', entityId: ZETA, kind: 'Single', payee: 'Alder Custody AG', status: 'Sent', amount: 18_500_00, currency: 'CHF', updatedAt: '2026-12-05T15:45:00Z' },
  { id: 'PAY-20411', entityId: ZETA, kind: 'Single', payee: 'HMRC', status: 'Completed', amount: 36_210_00, currency: 'GBP', updatedAt: '2026-12-01T09:00:00Z' },
  { id: 'PAY-20409', entityId: ZETA, kind: 'Single', payee: 'Wexford Audit LLP', status: 'Completed', amount: 9_600_00, currency: 'GBP', updatedAt: '2026-11-28T11:30:00Z' },
  { id: 'PAY-19876', entityId: DELTA, kind: 'Single', payee: 'Arden Supplies Ltd', status: 'Completed', amount: 6_240_00, currency: 'GBP', updatedAt: '2026-10-28T15:10:00Z' },
  { id: 'PAY-19875', entityId: DELTA, kind: 'Single', payee: 'Final balance transfer', status: 'Completed', amount: 81_955_40, currency: 'GBP', updatedAt: '2026-10-27T12:00:00Z' },
  { id: 'PAY-19871', entityId: DELTA, kind: 'Single', payee: 'Rhine Tools GmbH', status: 'Completed', amount: 3_100_00, currency: 'EUR', updatedAt: '2026-10-22T09:44:00Z' },
  { id: 'PAY-19866', entityId: DELTA, kind: 'Single', payee: 'Arden Supplies Ltd', status: 'Completed', amount: 5_980_00, currency: 'GBP', updatedAt: '2026-10-14T11:31:00Z' },
  { id: 'PAY-19860', entityId: DELTA, kind: 'Single', payee: 'Halcyon Office Ltd', status: 'Completed', amount: 1_450_00, currency: 'GBP', updatedAt: '2026-10-07T08:52:00Z' },
]

/** Acme's recent trades (canvas EntityDash); TRD-5521 is the one Recent activity says settled. */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_TRADES: Trade[] = [
  { id: 'TRD-5521', entityId: ACME, sell: 'GBP', buy: 'USD', rate: 1.2716, bought: 63_580_00, status: 'Settled', bookedAt: '2026-12-14T08:05:00Z' },
  { id: 'TRD-5520', entityId: ACME, sell: 'GBP', buy: 'EUR', rate: 1.1842, bought: 29_605_00, status: 'Pending', bookedAt: '2026-12-13T16:30:00Z' },
  { id: 'TRD-5518', entityId: ACME, sell: 'USD', buy: 'JPY', rate: 152.38, bought: 1_523_800, status: 'Settled', bookedAt: '2026-12-13T11:10:00Z' },
  { id: 'TRD-5517', entityId: ACME, sell: 'EUR', buy: 'CHF', rate: 0.9361, bought: 14_041_50, status: 'Pending', bookedAt: '2026-12-12T15:45:00Z' },
  { id: 'TRD-5515', entityId: ACME, sell: 'GBP', buy: 'SEK', rate: 13.214, bought: 264_280_00, status: 'Settled', bookedAt: '2026-12-12T10:20:00Z' },
  // Beta, Gamma, Epsilon, Zeta and Delta, as above.
  { id: 'TRD-6118', entityId: BETA, sell: 'GBP', buy: 'EUR', rate: 1.1838, bought: 59_190_00, status: 'Settled', bookedAt: '2026-12-14T09:20:00Z' },
  { id: 'TRD-6117', entityId: BETA, sell: 'EUR', buy: 'SEK', rate: 11.162, bought: 111_620_00, status: 'Settled', bookedAt: '2026-12-13T14:05:00Z' },
  { id: 'TRD-6115', entityId: BETA, sell: 'GBP', buy: 'USD', rate: 1.2702, bought: 25_404_00, status: 'Settled', bookedAt: '2026-12-12T11:40:00Z' },
  { id: 'TRD-6114', entityId: BETA, sell: 'GBP', buy: 'CHF', rate: 1.1104, bought: 11_104_00, status: 'Settled', bookedAt: '2026-12-11T10:15:00Z' },
  { id: 'TRD-6112', entityId: BETA, sell: 'USD', buy: 'GBP', rate: 0.7869, bought: 15_738_00, status: 'Settled', bookedAt: '2026-12-10T16:30:00Z' },
  { id: 'TRD-6210', entityId: GAMMA, sell: 'GBP', buy: 'EUR', rate: 1.1851, bought: 23_702_00, status: 'Settled', bookedAt: '2026-12-12T13:00:00Z' },
  { id: 'TRD-6208', entityId: GAMMA, sell: 'EUR', buy: 'GBP', rate: 0.8437, bought: 8_437_00, status: 'Settled', bookedAt: '2026-12-09T10:25:00Z' },
  { id: 'TRD-6330', entityId: EPSILON, sell: 'GBP', buy: 'USD', rate: 1.2716, bought: 63_580_00, status: 'Settled', bookedAt: '2026-12-14T08:05:00Z' },
  { id: 'TRD-6329', entityId: EPSILON, sell: 'GBP', buy: 'EUR', rate: 1.1842, bought: 29_605_00, status: 'Pending', bookedAt: '2026-12-13T16:30:00Z' },
  { id: 'TRD-6327', entityId: EPSILON, sell: 'USD', buy: 'JPY', rate: 152.38, bought: 1_523_800, status: 'Settled', bookedAt: '2026-12-13T11:10:00Z' },
  { id: 'TRD-6326', entityId: EPSILON, sell: 'EUR', buy: 'CHF', rate: 0.9361, bought: 14_041_50, status: 'Pending', bookedAt: '2026-12-12T15:45:00Z' },
  { id: 'TRD-6324', entityId: EPSILON, sell: 'GBP', buy: 'SEK', rate: 13.214, bought: 264_280_00, status: 'Settled', bookedAt: '2026-12-12T10:20:00Z' },
  { id: 'TRD-6415', entityId: ZETA, sell: 'GBP', buy: 'USD', rate: 1.2733, bought: 127_330_00, status: 'Settled', bookedAt: '2026-12-07T12:00:00Z' },
  { id: 'TRD-6413', entityId: ZETA, sell: 'GBP', buy: 'CHF', rate: 1.112, bought: 55_600_00, status: 'Settled', bookedAt: '2026-12-03T09:30:00Z' },
  { id: 'TRD-5876', entityId: DELTA, sell: 'EUR', buy: 'GBP', rate: 0.8441, bought: 8_441_00, status: 'Settled', bookedAt: '2026-10-26T10:00:00Z' },
  { id: 'TRD-5874', entityId: DELTA, sell: 'GBP', buy: 'EUR', rate: 1.181, bought: 5_905_00, status: 'Settled', bookedAt: '2026-10-20T14:15:00Z' },
  { id: 'TRD-5871', entityId: DELTA, sell: 'USD', buy: 'GBP', rate: 0.7902, bought: 3_950_00, status: 'Settled', bookedAt: '2026-10-15T09:05:00Z' },
  { id: 'TRD-5868', entityId: DELTA, sell: 'GBP', buy: 'USD', rate: 1.265, bought: 12_650_00, status: 'Settled', bookedAt: '2026-10-09T11:50:00Z' },
  { id: 'TRD-5865', entityId: DELTA, sell: 'GBP', buy: 'EUR', rate: 1.1795, bought: 2_948_75, status: 'Settled', bookedAt: '2026-10-02T16:40:00Z' },
]

/** Acme's Treasury account, asked for and still with compliance (spec: seed data; canvas Accounts). */
export const SEED_VIRTUAL_IBAN_REQUESTS: VirtualIbanRequest[] = [
  {
    id: 'viban-treasury',
    entityId: ACME,
    name: 'Treasury',
    purpose: 'Treasury and reserves',
    currency: 'GBP',
    status: 'Pending',
    requestedBy: 'Andrew Mensah',
    requestedAt: '2026-12-12T10:40:00Z',
  },
]

/**
 * Acme's ledger: Vendors' lines as the canvas's AccountDetail has them, and a few for each other account, so none is
 * empty. Slice 4.7 brings the rest of the spec's 30.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_TRANSACTIONS: Transaction[] = [
  { id: 'TXN-90121', entityId: ACME, accountId: VENDORS, at: '2026-12-14T08:05:00Z', description: 'Trade TRD-5521 · Sell GBP', type: 'FX sell', reference: 'TRD-5521', amount: -50_000_00, currency: 'GBP' },
  { id: 'TXN-90118', entityId: ACME, accountId: VENDORS, at: '2026-12-13T16:10:00Z', description: 'Corvo Logistics GmbH', type: 'Payment in', reference: 'INV-0039', amount: 18_000_00, currency: 'EUR' },
  { id: 'TXN-90117', entityId: ACME, accountId: VENDORS, at: '2026-12-13T15:05:00Z', description: 'Straits Marine Pte Ltd', type: 'Payment out', reference: 'SM-0912', amount: -3_201_12, currency: 'GBP' },
  { id: 'TXN-90112', entityId: ACME, accountId: VENDORS, at: '2026-12-12T09:12:00Z', description: 'Transfer to Contractors', type: 'Internal transfer', reference: 'Q4 float', amount: -25_000_00, currency: 'GBP' },
  { id: 'TXN-90113', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-12T09:12:00Z', description: 'Transfer from Vendors', type: 'Internal transfer', reference: 'Q4 float', amount: 25_000_00, currency: 'GBP' },
  { id: 'TXN-90109', entityId: ACME, accountId: VENDORS, at: '2026-12-11T11:44:00Z', description: 'Hollis Retail plc', type: 'Payment in', reference: 'HR-PO-5521', amount: 62_400_00, currency: 'GBP' },
  { id: 'TXN-90106', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-11T10:30:00Z', description: 'Fernhill Design Studio', type: 'Payment out', reference: 'FDS-1124', amount: -4_250_00, currency: 'GBP' },
  { id: 'TXN-90104', entityId: ACME, accountId: CLIENTS, at: '2026-12-10T15:20:00Z', description: 'Aldgate Partners LLP', type: 'Payment in', reference: 'AP-Q4-07', amount: 120_000_00, currency: 'GBP' },
  { id: 'TXN-90101', entityId: ACME, accountId: VENDORS, at: '2026-12-10T10:44:00Z', description: 'Harbourline Ltd', type: 'Payment out', reference: 'HL-DEC-01', amount: -9_800_00, currency: 'GBP' },
  { id: 'TXN-90098', entityId: ACME, accountId: CLIENTS, at: '2026-12-09T09:00:00Z', description: 'Monthly account fee', type: 'Fee', reference: 'FEE-2026-11', amount: -25_00, currency: 'GBP' },
]
