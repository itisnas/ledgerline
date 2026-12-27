import type {
  Account,
  InboundDetails,
  Payment,
  SubAccountRequest,
  Trade,
  Transaction,
  VirtualIbanRequest,
} from '@/contract'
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
 * Acme's accounts (canvas EntityDash), in the spec's currencies (the canvas gives only their counts). Each holds its
 * other currencies first, and the pounds that bring its estimate at mid rates to the canvas's figure: Vendors
 * 1,245,987.50, Contractors 842,350.00 and Clients 2,015,234.20 GBP. Together they come to 4,103,571.70 GBP.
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
      { currency: 'GBP', amount: 612_682_75 },
      { currency: 'EUR', amount: 120_400_00 },
      { currency: 'USD', amount: 64_250_00 },
      { currency: 'AUD', amount: 58_000_00 },
      { currency: 'CAD', amount: 41_250_00 },
      { currency: 'JPY', amount: 4_800_000 },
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
      { currency: 'GBP', amount: 1_233_548_26 },
      { currency: 'EUR', amount: 312_500_00 },
      { currency: 'USD', amount: 240_750_00 },
      { currency: 'SGD', amount: 86_400_00 },
      { currency: 'HKD', amount: 650_000_00 },
      { currency: 'AED', amount: 420_000_00 },
      { currency: 'CNY', amount: 1_150_000_00 },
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
  // Money between Beta and its sub-account Gamma moves as internal transfers, in the ledger below, not as payments.
  { id: 'PAY-20118', entityId: BETA, kind: 'Single', payee: 'Kelso Engineering Ltd', status: 'Completed', amount: 18_400_00, currency: 'GBP', updatedAt: '2026-12-14T10:02:00Z' },
  { id: 'PAY-20117', entityId: BETA, kind: 'Single', payee: 'Ostra Metals SA', status: 'Sent', amount: 9_250_00, currency: 'EUR', updatedAt: '2026-12-13T16:40:00Z' },
  { id: 'PAY-20114', entityId: BETA, kind: 'Single', payee: 'Pinecrest Payroll', status: 'Completed', amount: 126_300_00, currency: 'GBP', updatedAt: '2026-12-12T08:00:00Z' },
  { id: 'PAY-20112', entityId: BETA, kind: 'Single', payee: 'Lindqvist AB', status: 'Processing', amount: 72_000_00, currency: 'SEK', updatedAt: '2026-12-11T14:22:00Z' },
  { id: 'PAY-20110', entityId: BETA, kind: 'Single', payee: 'Harrow Steel Ltd', status: 'Completed', amount: 21_600_00, currency: 'GBP', updatedAt: '2026-12-10T11:20:00Z' },
  { id: 'PAY-20210', entityId: GAMMA, kind: 'Single', payee: 'Harbour Client Trust', status: 'Completed', amount: 12_000_00, currency: 'GBP', updatedAt: '2026-12-13T15:30:00Z' },
  { id: 'PAY-20209', entityId: GAMMA, kind: 'Single', payee: 'Vasquez & Ortega SL', status: 'Sent', amount: 8_400_00, currency: 'EUR', updatedAt: '2026-12-13T11:05:00Z' },
  { id: 'PAY-20205', entityId: GAMMA, kind: 'Single', payee: 'Fenwick Advisory Ltd', status: 'Completed', amount: 3_750_00, currency: 'GBP', updatedAt: '2026-12-10T16:20:00Z' },
  { id: 'PAY-20204', entityId: GAMMA, kind: 'Single', payee: 'Moreau Conseil SARL', status: 'Processing', amount: 1_980_00, currency: 'EUR', updatedAt: '2026-12-10T10:12:00Z' },
  { id: 'PAY-20202', entityId: GAMMA, kind: 'Single', payee: 'Calder Legal LLP', status: 'Completed', amount: 2_200_00, currency: 'GBP', updatedAt: '2026-12-09T15:10:00Z' },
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

/** Acme's trades as the canvas's Trades board has them; TRD-5521 is the one Recent activity says settled. */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_TRADES: Trade[] = [
  { id: 'TRD-5521', entityId: ACME, sell: 'GBP', buy: 'USD', rate: 1.2716, bought: 63_580_00, status: 'Settled', bookedAt: '2026-12-14T07:58:00Z' },
  { id: 'TRD-5520', entityId: ACME, sell: 'GBP', buy: 'EUR', rate: 1.1842, bought: 29_605_00, status: 'Pending', bookedAt: '2026-12-14T07:40:00Z' },
  { id: 'TRD-5519', entityId: ACME, sell: 'USD', buy: 'JPY', rate: 152.38, bought: 1_523_800, status: 'Settled', bookedAt: '2026-12-13T10:12:00Z' },
  { id: 'TRD-5518', entityId: ACME, sell: 'EUR', buy: 'CHF', rate: 0.9361, bought: 14_041_50, status: 'Pending', bookedAt: '2026-12-13T09:30:00Z' },
  { id: 'TRD-5517', entityId: ACME, sell: 'GBP', buy: 'SEK', rate: 13.214, bought: 264_280_00, status: 'Settled', bookedAt: '2026-12-11T11:05:00Z' },
  { id: 'TRD-5516', entityId: ACME, sell: 'GBP', buy: 'NOK', rate: 14.109, bought: 42_327_00, status: 'Settled', bookedAt: '2026-12-10T09:48:00Z' },
  { id: 'TRD-5515', entityId: ACME, sell: 'EUR', buy: 'GBP', rate: 0.8445, bought: 15_201_00, status: 'Settled', bookedAt: '2026-12-09T13:20:00Z' },
  { id: 'TRD-5514', entityId: ACME, sell: 'GBP', buy: 'AED', rate: 4.671, bought: 56_052_00, status: 'Settled', bookedAt: '2026-12-05T08:55:00Z' },
  { id: 'TRD-5513', entityId: ACME, sell: 'GBP', buy: 'CNY', rate: 9.184, bought: 275_520_00, status: 'Settled', bookedAt: '2026-12-02T15:41:00Z' },
  { id: 'TRD-5512', entityId: ACME, sell: 'USD', buy: 'CAD', rate: 1.377, bought: 11_016_00, status: 'Settled', bookedAt: '2026-11-28T10:02:00Z' },
  // Beta, Gamma, Epsilon, Zeta and Delta, as above.
  { id: 'TRD-6118', entityId: BETA, sell: 'GBP', buy: 'EUR', rate: 1.1838, bought: 59_190_00, status: 'Settled', bookedAt: '2026-12-14T09:20:00Z' },
  { id: 'TRD-6117', entityId: BETA, sell: 'EUR', buy: 'SEK', rate: 11.162, bought: 111_620_00, status: 'Settled', bookedAt: '2026-12-13T14:05:00Z' },
  { id: 'TRD-6115', entityId: BETA, sell: 'GBP', buy: 'USD', rate: 1.2702, bought: 25_404_00, status: 'Settled', bookedAt: '2026-12-12T11:40:00Z' },
  { id: 'TRD-6114', entityId: BETA, sell: 'GBP', buy: 'CHF', rate: 1.1104, bought: 11_104_00, status: 'Settled', bookedAt: '2026-12-11T10:15:00Z' },
  { id: 'TRD-6112', entityId: BETA, sell: 'USD', buy: 'GBP', rate: 0.7869, bought: 15_738_00, status: 'Settled', bookedAt: '2026-12-10T16:30:00Z' },
  { id: 'TRD-6210', entityId: GAMMA, sell: 'GBP', buy: 'EUR', rate: 1.1851, bought: 23_702_00, status: 'Settled', bookedAt: '2026-12-12T13:00:00Z' },
  { id: 'TRD-6208', entityId: GAMMA, sell: 'EUR', buy: 'GBP', rate: 0.8437, bought: 8_437_00, status: 'Settled', bookedAt: '2026-12-09T10:25:00Z' },
  { id: 'TRD-6206', entityId: GAMMA, sell: 'EUR', buy: 'GBP', rate: 0.8441, bought: 12_661_50, status: 'Settled', bookedAt: '2026-12-06T10:40:00Z' },
  { id: 'TRD-6204', entityId: GAMMA, sell: 'GBP', buy: 'EUR', rate: 1.1866, bought: 11_866_00, status: 'Settled', bookedAt: '2026-12-03T14:10:00Z' },
  { id: 'TRD-6202', entityId: GAMMA, sell: 'GBP', buy: 'EUR', rate: 1.1859, bought: 5_929_50, status: 'Settled', bookedAt: '2026-11-27T09:20:00Z' },
  { id: 'TRD-6330', entityId: EPSILON, sell: 'GBP', buy: 'USD', rate: 1.2716, bought: 63_580_00, status: 'Settled', bookedAt: '2026-12-14T08:05:00Z' },
  { id: 'TRD-6329', entityId: EPSILON, sell: 'GBP', buy: 'EUR', rate: 1.1842, bought: 29_605_00, status: 'Pending', bookedAt: '2026-12-13T16:30:00Z' },
  { id: 'TRD-6327', entityId: EPSILON, sell: 'USD', buy: 'JPY', rate: 152.38, bought: 1_523_800, status: 'Settled', bookedAt: '2026-12-13T11:10:00Z' },
  { id: 'TRD-6326', entityId: EPSILON, sell: 'EUR', buy: 'CHF', rate: 0.9361, bought: 14_041_50, status: 'Pending', bookedAt: '2026-12-12T15:45:00Z' },
  { id: 'TRD-6324', entityId: EPSILON, sell: 'GBP', buy: 'SEK', rate: 13.214, bought: 264_280_00, status: 'Settled', bookedAt: '2026-12-12T10:20:00Z' },
  { id: 'TRD-6415', entityId: ZETA, sell: 'GBP', buy: 'USD', rate: 1.2733, bought: 127_330_00, status: 'Settled', bookedAt: '2026-12-07T12:00:00Z' },
  { id: 'TRD-6413', entityId: ZETA, sell: 'GBP', buy: 'CHF', rate: 1.112, bought: 55_600_00, status: 'Settled', bookedAt: '2026-12-03T09:30:00Z' },
  { id: 'TRD-6411', entityId: ZETA, sell: 'GBP', buy: 'USD', rate: 1.2745, bought: 63_725_00, status: 'Settled', bookedAt: '2026-11-30T11:15:00Z' },
  { id: 'TRD-6409', entityId: ZETA, sell: 'USD', buy: 'CHF', rate: 0.8731, bought: 17_462_00, status: 'Settled', bookedAt: '2026-11-25T10:05:00Z' },
  { id: 'TRD-6407', entityId: ZETA, sell: 'GBP', buy: 'CHF', rate: 1.1155, bought: 22_310_00, status: 'Settled', bookedAt: '2026-11-20T14:30:00Z' },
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

/** With compliance (canvas CmpRequests), oldest first. */
export const SEED_SUB_ACCOUNT_REQUESTS: SubAccountRequest[] = [
  {
    id: 'sub-acme-europe',
    entityId: ACME,
    name: 'Acme Europe',
    purpose: 'Subsidiary',
    currency: 'EUR',
    status: 'Pending',
    requestedBy: 'Andrew Mensah',
    requestedAt: '2026-12-13T14:25:00Z',
  },
  {
    id: 'sub-beta-payroll',
    entityId: BETA,
    name: 'Beta Payroll',
    purpose: 'Payroll',
    currency: 'GBP',
    status: 'Pending',
    requestedBy: 'Andrew Mensah',
    requestedAt: '2026-12-14T09:15:00Z',
  },
]

/** Who the seeded inbound payments come from, with each payer's (fictional) bank. */
// One row per payer, so the seed reads as a table.
// prettier-ignore
const PAID_BY = {
  aldgate: { payer: 'Aldgate Partners LLP', payerIban: 'GB10 WSTW 3091 2277 4503 18', payerBank: 'Westway Bank · London, United Kingdom', rail: 'Faster Payments' },
  arcadia: { payer: 'Arcadia Payments Ltd', payerIban: 'GB66 CRWN 4088 1251 2209 64', payerBank: 'Crownfield Bank · Leeds, United Kingdom', rail: 'Faster Payments' },
  corvo: { payer: 'Corvo Logistics GmbH', payerIban: 'DE89 3704 0044 0532 0130 00', payerBank: 'Hanse Handelsbank · Hamburg, Germany', rail: 'SEPA Credit Transfer' },
  hollis: { payer: 'Hollis Retail plc', payerIban: 'GB71 CRWN 4088 1260 4177 35', payerBank: 'Crownfield Bank · Leeds, United Kingdom', rail: 'Faster Payments' },
  lindgren: { payer: 'Lindgren Holdings AB', payerIban: 'SE45 5000 0000 0583 9825 7466', payerBank: 'Norrland Bank · Stockholm, Sweden', rail: 'SEPA Credit Transfer' },
  marlow: { payer: 'Marlow & Finch LLP', payerIban: 'GB61 NRTH 8306 0855 1029 47', payerBank: 'Northbank plc · Edinburgh, United Kingdom', rail: 'Faster Payments' },
} satisfies Record<string, InboundDetails>

/**
 * Acme's 30 lines (spec: seed data): the newest 16 as the canvas's Transactions board has them, with both lines of each
 * trade it shows, then older ones for each account. Then 5 to 10 lines each for Beta, Gamma, Epsilon, Zeta and Delta,
 * from their payments and trades. Every line is in a currency its account holds. Those from one moment follow each
 * other latest first, as the ledger is read.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_TRANSACTIONS: Transaction[] = [
  { id: 'INB-77124', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-14T09:41:00Z', description: 'Returned · Marlow & Finch LLP', type: 'Payment in', reference: 'MF-LEGAL-11', amount: 1_200_00, currency: 'GBP', inbound: PAID_BY.marlow },
  { id: 'TXN-90121', entityId: ACME, accountId: VENDORS, at: '2026-12-14T08:05:00Z', description: 'Trade TRD-5521 · Sell GBP', type: 'FX sell', reference: 'TRD-5521', amount: -50_000_00, currency: 'GBP' },
  { id: 'TXN-90122', entityId: ACME, accountId: VENDORS, at: '2026-12-14T08:05:00Z', description: 'Trade TRD-5521 · Buy USD', type: 'FX buy', reference: 'TRD-5521', amount: 63_580_00, currency: 'USD' },
  { id: 'INB-77120', entityId: ACME, accountId: VENDORS, at: '2026-12-13T16:10:00Z', description: 'Corvo Logistics GmbH', type: 'Payment in', reference: 'INV-0039', amount: 18_000_00, currency: 'EUR', inbound: PAID_BY.corvo },
  { id: 'TXN-90120', entityId: ACME, accountId: VENDORS, at: '2026-12-13T15:05:00Z', description: 'Straits Marine Pte Ltd · 5,420.00 SGD', type: 'Payment out', reference: 'SM-0912', amount: -3_201_12, currency: 'GBP' },
  { id: 'TXN-90119', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-12T16:00:00Z', description: 'Marlow & Finch LLP', type: 'Payment out', reference: 'MF-LEGAL-11', amount: -1_200_00, currency: 'GBP' },
  { id: 'TXN-90117', entityId: ACME, accountId: VENDORS, at: '2026-12-12T09:12:00Z', description: 'Transfer to Contractors', type: 'Internal transfer', reference: 'Q4 float', amount: -25_000_00, currency: 'GBP' },
  { id: 'TXN-90118', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-12T09:12:00Z', description: 'Transfer from Vendors', type: 'Internal transfer', reference: 'Q4 float', amount: 25_000_00, currency: 'GBP' },
  { id: 'INB-77113', entityId: ACME, accountId: VENDORS, at: '2026-12-11T11:44:00Z', description: 'Hollis Retail plc', type: 'Payment in', reference: 'HR-PO-5521', amount: 62_400_00, currency: 'GBP', inbound: PAID_BY.hollis },
  { id: 'TXN-90115', entityId: ACME, accountId: VENDORS, at: '2026-12-11T11:05:00Z', description: 'Trade TRD-5517 · Sell GBP', type: 'FX sell', reference: 'TRD-5517', amount: -20_000_00, currency: 'GBP' },
  { id: 'TXN-90116', entityId: ACME, accountId: VENDORS, at: '2026-12-11T11:05:00Z', description: 'Trade TRD-5517 · Buy SEK', type: 'FX buy', reference: 'TRD-5517', amount: 264_280_00, currency: 'SEK' },
  { id: 'TXN-90114', entityId: ACME, accountId: VENDORS, at: '2026-12-10T10:44:00Z', description: 'Harbourline Ltd', type: 'Payment out', reference: 'HL-DEC-01', amount: -9_800_00, currency: 'GBP' },
  { id: 'TXN-90112', entityId: ACME, accountId: VENDORS, at: '2026-12-10T09:26:00Z', description: 'Southern Cross Supplies Pty Ltd · 7,010.69 AUD', type: 'Payment out', reference: 'SC-1209', amount: -3_632_48, currency: 'GBP' },
  { id: 'TXN-90113', entityId: ACME, accountId: VENDORS, at: '2026-12-10T09:26:00Z', description: 'SWIFT fee · PAY-10469', type: 'Fee', reference: 'PAY-10469', amount: -15_00, currency: 'GBP' },
  { id: 'TXN-90110', entityId: ACME, accountId: VENDORS, at: '2026-12-09T13:20:00Z', description: 'Trade TRD-5515 · Sell EUR', type: 'FX sell', reference: 'TRD-5515', amount: -18_000_00, currency: 'EUR' },
  { id: 'TXN-90111', entityId: ACME, accountId: VENDORS, at: '2026-12-09T13:20:00Z', description: 'Trade TRD-5515 · Buy GBP', type: 'FX buy', reference: 'TRD-5515', amount: 15_201_00, currency: 'GBP' },
  { id: 'TXN-90109', entityId: ACME, accountId: CLIENTS, at: '2026-12-09T09:00:00Z', description: 'Monthly account fee', type: 'Fee', reference: 'FEE-2026-11', amount: -25_00, currency: 'GBP' },
  { id: 'INB-77102', entityId: ACME, accountId: CLIENTS, at: '2026-12-08T15:20:00Z', description: 'Aldgate Partners LLP', type: 'Payment in', reference: 'AP-Q4-07', amount: 120_000_00, currency: 'GBP', inbound: PAID_BY.aldgate },
  { id: 'TXN-90108', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-08T10:30:00Z', description: 'Fernhill Design Studio', type: 'Payment out', reference: 'FDS-1124', amount: -4_250_00, currency: 'GBP' },
  { id: 'TXN-90107', entityId: ACME, accountId: VENDORS, at: '2026-12-07T10:30:00Z', description: 'Abbot Packaging Ltd', type: 'Payment out', reference: 'AP-3390', amount: -4_120_00, currency: 'GBP' },
  { id: 'TXN-90105', entityId: ACME, accountId: VENDORS, at: '2026-12-05T08:55:00Z', description: 'Trade TRD-5514 · Sell GBP', type: 'FX sell', reference: 'TRD-5514', amount: -12_000_00, currency: 'GBP' },
  { id: 'TXN-90106', entityId: ACME, accountId: CLIENTS, at: '2026-12-05T08:55:00Z', description: 'Trade TRD-5514 · Buy AED', type: 'FX buy', reference: 'TRD-5514', amount: 56_052_00, currency: 'AED' },
  { id: 'INB-77088', entityId: ACME, accountId: VENDORS, at: '2026-12-04T14:12:00Z', description: 'Hollis Retail plc', type: 'Payment in', reference: 'HR-PO-5502', amount: 38_750_00, currency: 'GBP', inbound: PAID_BY.hollis },
  { id: 'TXN-90103', entityId: ACME, accountId: CLIENTS, at: '2026-12-02T15:41:00Z', description: 'Trade TRD-5513 · Sell GBP', type: 'FX sell', reference: 'TRD-5513', amount: -30_000_00, currency: 'GBP' },
  { id: 'TXN-90104', entityId: ACME, accountId: CLIENTS, at: '2026-12-02T15:41:00Z', description: 'Trade TRD-5513 · Buy CNY', type: 'FX buy', reference: 'TRD-5513', amount: 275_520_00, currency: 'CNY' },
  { id: 'TXN-90102', entityId: ACME, accountId: CONTRACTORS, at: '2026-12-01T11:20:00Z', description: 'Bluefin Software Inc', type: 'Payment out', reference: 'BF-SUB-NOV', amount: -4_750_00, currency: 'USD' },
  { id: 'INB-77061', entityId: ACME, accountId: CLIENTS, at: '2026-11-30T14:35:00Z', description: 'Aldgate Partners LLP', type: 'Payment in', reference: 'AP-Q4-06', amount: 85_000_00, currency: 'GBP', inbound: PAID_BY.aldgate },
  { id: 'TXN-90101', entityId: ACME, accountId: CONTRACTORS, at: '2026-11-30T10:15:00Z', description: 'Fernhill Design Studio', type: 'Payment out', reference: 'FDS-1098', amount: -3_900_00, currency: 'GBP' },
  { id: 'TXN-90099', entityId: ACME, accountId: CONTRACTORS, at: '2026-11-28T10:02:00Z', description: 'Trade TRD-5512 · Sell USD', type: 'FX sell', reference: 'TRD-5512', amount: -8_000_00, currency: 'USD' },
  { id: 'TXN-90100', entityId: ACME, accountId: CONTRACTORS, at: '2026-11-28T10:02:00Z', description: 'Trade TRD-5512 · Buy CAD', type: 'FX buy', reference: 'TRD-5512', amount: 11_016_00, currency: 'CAD' },
  { id: 'TXN-91208', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-14T10:02:00Z', description: 'Kelso Engineering Ltd', type: 'Payment out', reference: 'KE-4471', amount: -18_400_00, currency: 'GBP' },
  { id: 'TXN-91207', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-14T09:20:00Z', description: 'Trade TRD-6118 · Sell GBP', type: 'FX sell', reference: 'TRD-6118', amount: -50_000_00, currency: 'GBP' },
  { id: 'TXN-91206', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-14T09:20:00Z', description: 'Trade TRD-6118 · Buy EUR', type: 'FX buy', reference: 'TRD-6118', amount: 59_190_00, currency: 'EUR' },
  { id: 'TXN-91205', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-13T16:40:00Z', description: 'Ostra Metals SA', type: 'Payment out', reference: 'OM-2290', amount: -9_250_00, currency: 'EUR' },
  { id: 'TXN-91204', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-13T09:15:00Z', description: 'Transfer to Gamma Services', type: 'Internal transfer', reference: 'Client float', amount: -40_000_00, currency: 'GBP' },
  { id: 'TXN-91203', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-12T09:40:00Z', description: 'Transfer from Gamma Services', type: 'Internal transfer', reference: 'Fee recharge', amount: 2_500_00, currency: 'GBP' },
  { id: 'TXN-91202', entityId: BETA, accountId: BETA_PAYROLL, at: '2026-12-12T08:00:00Z', description: 'Pinecrest Payroll', type: 'Payment out', reference: 'PAYROLL-DEC', amount: -126_300_00, currency: 'GBP' },
  { id: 'TXN-91201', entityId: BETA, accountId: BETA_OPERATIONS, at: '2026-12-09T09:00:00Z', description: 'Monthly account fee', type: 'Fee', reference: 'FEE-2026-11', amount: -25_00, currency: 'GBP' },
  { id: 'INB-77121', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-13T16:10:00Z', description: 'Lindgren Holdings AB', type: 'Payment in', reference: 'LH-DEC-14', amount: 42_000_00, currency: 'EUR', inbound: PAID_BY.lindgren },
  { id: 'TXN-92207', entityId: GAMMA, accountId: GAMMA_CLIENT_FUNDS, at: '2026-12-13T15:30:00Z', description: 'Harbour Client Trust', type: 'Payment out', reference: 'HCT-0412', amount: -12_000_00, currency: 'GBP' },
  { id: 'TXN-92206', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-13T11:05:00Z', description: 'Vasquez & Ortega SL', type: 'Payment out', reference: 'VO-2026-88', amount: -8_400_00, currency: 'EUR' },
  { id: 'TXN-92205', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-13T09:15:00Z', description: 'Transfer from Beta Industries', type: 'Internal transfer', reference: 'Client float', amount: 40_000_00, currency: 'GBP' },
  { id: 'TXN-92204', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-12T13:00:00Z', description: 'Trade TRD-6210 · Sell GBP', type: 'FX sell', reference: 'TRD-6210', amount: -20_000_00, currency: 'GBP' },
  { id: 'TXN-92203', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-12T13:00:00Z', description: 'Trade TRD-6210 · Buy EUR', type: 'FX buy', reference: 'TRD-6210', amount: 23_702_00, currency: 'EUR' },
  { id: 'TXN-92202', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-12T09:40:00Z', description: 'Transfer to Beta Industries', type: 'Internal transfer', reference: 'Fee recharge', amount: -2_500_00, currency: 'GBP' },
  { id: 'TXN-92201', entityId: GAMMA, accountId: GAMMA_OPERATING, at: '2026-12-10T16:20:00Z', description: 'Fenwick Advisory Ltd', type: 'Payment out', reference: 'FA-1187', amount: -3_750_00, currency: 'GBP' },
  { id: 'TXN-93308', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, at: '2026-12-14T11:05:00Z', description: 'Client 40218 · Halvorsen', type: 'Payment out', reference: 'WD-40218', amount: -2_450_00, currency: 'GBP' },
  { id: 'TXN-93307', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, at: '2026-12-14T10:48:00Z', description: 'Client 40112 · Ruiz Prado', type: 'Payment out', reference: 'WD-40112', amount: -780_00, currency: 'EUR' },
  { id: 'TXN-93306', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, at: '2026-12-14T09:30:00Z', description: 'Client 39987 · Nakamura', type: 'Payment out', reference: 'WD-39987', amount: -1_200_00, currency: 'USD' },
  { id: 'TXN-93305', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, at: '2026-12-14T08:05:00Z', description: 'Trade TRD-6330 · Sell GBP', type: 'FX sell', reference: 'TRD-6330', amount: -50_000_00, currency: 'GBP' },
  { id: 'TXN-93304', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, at: '2026-12-14T08:05:00Z', description: 'Trade TRD-6330 · Buy USD', type: 'FX buy', reference: 'TRD-6330', amount: 63_580_00, currency: 'USD' },
  { id: 'TXN-93303', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, at: '2026-12-13T06:00:00Z', description: 'Card scheme settlement', type: 'Payment out', reference: 'CS-2026-1213', amount: -412_880_00, currency: 'GBP' },
  { id: 'INB-77110', entityId: EPSILON, accountId: EPSILON_OPERATING, at: '2026-12-10T14:30:00Z', description: 'Arcadia Payments Ltd', type: 'Payment in', reference: 'AP-SETTLE-49', amount: 18_600_00, currency: 'GBP', inbound: PAID_BY.arcadia },
  { id: 'TXN-93301', entityId: EPSILON, accountId: EPSILON_OPERATING, at: '2026-12-09T09:00:00Z', description: 'Monthly account fee', type: 'Fee', reference: 'FEE-2026-11', amount: -25_00, currency: 'GBP' },
  { id: 'TXN-94409', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-09T14:20:00Z', description: 'Northgate Fund Admin', type: 'Payment out', reference: 'NFA-Q4', amount: -24_000_00, currency: 'GBP' },
  { id: 'TXN-94408', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-08T10:00:00Z', description: 'Kestrel Partners LP', type: 'Payment out', reference: 'KP-CALL-7', amount: -150_000_00, currency: 'USD' },
  { id: 'TXN-94407', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-07T12:00:00Z', description: 'Trade TRD-6415 · Sell GBP', type: 'FX sell', reference: 'TRD-6415', amount: -100_000_00, currency: 'GBP' },
  { id: 'TXN-94406', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-07T12:00:00Z', description: 'Trade TRD-6415 · Buy USD', type: 'FX buy', reference: 'TRD-6415', amount: 127_330_00, currency: 'USD' },
  { id: 'TXN-94405', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-05T15:45:00Z', description: 'Alder Custody AG', type: 'Payment out', reference: 'AC-FEE-Q4', amount: -18_500_00, currency: 'CHF' },
  { id: 'TXN-94404', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-03T09:30:00Z', description: 'Trade TRD-6413 · Sell GBP', type: 'FX sell', reference: 'TRD-6413', amount: -50_000_00, currency: 'GBP' },
  { id: 'TXN-94403', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-12-03T09:30:00Z', description: 'Trade TRD-6413 · Buy CHF', type: 'FX buy', reference: 'TRD-6413', amount: 55_600_00, currency: 'CHF' },
  { id: 'TXN-94402', entityId: ZETA, accountId: ZETA_DISTRIBUTIONS, at: '2026-12-01T09:00:00Z', description: 'HMRC', type: 'Payment out', reference: 'VAT-Q3', amount: -36_210_00, currency: 'GBP' },
  { id: 'TXN-94401', entityId: ZETA, accountId: ZETA_HOLDINGS, at: '2026-11-28T11:30:00Z', description: 'Wexford Audit LLP', type: 'Payment out', reference: 'WA-2026-31', amount: -9_600_00, currency: 'GBP' },
  { id: 'TXN-89810', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-28T15:10:00Z', description: 'Arden Supplies Ltd', type: 'Payment out', reference: 'AS-7731', amount: -6_240_00, currency: 'GBP' },
  { id: 'TXN-89809', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-27T12:00:00Z', description: 'Final balance transfer', type: 'Payment out', reference: 'CLOSURE', amount: -81_955_40, currency: 'GBP' },
  { id: 'TXN-89808', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-26T10:00:00Z', description: 'Trade TRD-5876 · Sell EUR', type: 'FX sell', reference: 'TRD-5876', amount: -10_000_00, currency: 'EUR' },
  { id: 'TXN-89807', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-26T10:00:00Z', description: 'Trade TRD-5876 · Buy GBP', type: 'FX buy', reference: 'TRD-5876', amount: 8_441_00, currency: 'GBP' },
  { id: 'TXN-89806', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-22T09:44:00Z', description: 'Rhine Tools GmbH', type: 'Payment out', reference: 'RT-55102', amount: -3_100_00, currency: 'EUR' },
  { id: 'TXN-89805', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-20T14:15:00Z', description: 'Trade TRD-5874 · Sell GBP', type: 'FX sell', reference: 'TRD-5874', amount: -5_000_00, currency: 'GBP' },
  { id: 'TXN-89804', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-20T14:15:00Z', description: 'Trade TRD-5874 · Buy EUR', type: 'FX buy', reference: 'TRD-5874', amount: 5_905_00, currency: 'EUR' },
  { id: 'TXN-89803', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-14T11:31:00Z', description: 'Arden Supplies Ltd', type: 'Payment out', reference: 'AS-7698', amount: -5_980_00, currency: 'GBP' },
  { id: 'TXN-89802', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-07T08:52:00Z', description: 'Halcyon Office Ltd', type: 'Payment out', reference: 'HO-OCT', amount: -1_450_00, currency: 'GBP' },
  { id: 'TXN-89801', entityId: DELTA, accountId: DELTA_MAIN, at: '2026-10-02T16:40:00Z', description: 'Monthly account fee', type: 'Fee', reference: 'FEE-2026-09', amount: -25_00, currency: 'GBP' },
]
