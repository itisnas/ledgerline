import { PAYMENT_KIND, PAYMENT_STATUS, PURPOSE_CODE, type BulkPayment, type Person } from '@/contract'
import {
  BETA_OPERATIONS,
  BETA_PAYROLL,
  CLIENTS,
  CONTRACTORS,
  DELTA_MAIN,
  EPSILON_CLIENT_MONEY,
  GAMMA_CLIENT_FUNDS,
  GAMMA_OPERATING,
  VENDORS,
  ZETA_DISTRIBUTIONS,
  ZETA_HOLDINGS,
} from './account-ids'
import { ACME, BETA, DELTA, EPSILON, GAMMA, ZETA } from './entity-ids'
import { withHistory, type SeededPayment } from './payment-history'
import * as payees from './payees'
import { ANDREW } from './user-ids'

// Who else creates payments (spec: Acme Corp users; the rest are the other entities'). None of them signs in.
const SARA: Person = { id: 'u-sara', name: 'Sara Okafor' }
const JAMES: Person = { id: 'u-james', name: 'James Reid' }
const HELEN: Person = { id: 'u-helen', name: 'Helen Marsh' }
const JULIA: Person = { id: 'u-julia', name: 'Julia Stone' }
const RAVI: Person = { id: 'u-ravi', name: 'Ravi Nair' }

// The payees' banks, all fictional; in the UK, a sort code's first two digits say which.
const NORTHBANK = { payeeBank: 'Northbank plc', payeeBic: 'NRTHGB2M' }
const WESTWAY = { payeeBank: 'Westway Bank', payeeBic: 'WSTWGB21' }
const CROWNFIELD = { payeeBank: 'Crownfield Bank', payeeBic: 'CRWNGB2L' }
const SEVERNSIDE = { payeeBank: 'Severnside Bank', payeeBic: 'SVRNGB21' }
const HANSE = { payeeBank: 'Hanse Handelsbank', payeeBic: 'HNSHDEHH' }
const POLDER = { payeeBank: 'Polderbank', payeeBic: 'PLDRNL2R' }
const DEUX_RIVES = { payeeBank: 'Banque des Deux Rives', payeeBic: 'BDRVFRPP' }
const MARISOL = { payeeBank: 'Banco Marisol', payeeBic: 'BMSLESMM' }
const NORRLAND = { payeeBank: 'Norrland Bank', payeeBic: 'NRLDSESS' }
const ALPENRAND = { payeeBank: 'Alpenrand Bank', payeeBic: 'ALPRCHZZ' }
const LONE_PINE = { payeeBank: 'Lone Pine National Bank', payeeBic: 'LNPNUS44' }
const STRAITSGATE = { payeeBank: 'Straitsgate Bank', payeeBic: 'STGTSGSG' }
const CORAL_COAST = { payeeBank: 'Coral Coast Bank', payeeBic: 'CCBKAU2B' }
const AL_WAHA = { payeeBank: 'Al Waha Bank', payeeBic: 'WAHAAEAD' }

// Payees paid more than once, each with their (fictional) bank details.
const ARDEN = {
  payee: 'Arden Supplies Ltd',
  payeeAccount: '30-22-67 81940035',
  city: 'Reading',
  country: 'GB',
  ...WESTWAY,
}
const BLUEFIN = {
  payeeId: payees.BLUEFIN,
  payee: 'Bluefin Software Inc',
  payeeAccount: '8830215567',
  city: 'Boston',
  country: 'US',
  ...LONE_PINE,
}
const FERNHILL = {
  payee: 'Fernhill Design Studio',
  payeeAccount: '60-20-49 37781154',
  city: 'Bath',
  country: 'GB',
  ...SEVERNSIDE,
}
const OAKRIDGE = {
  payee: 'Oakridge Supplies',
  payeeAccount: '16-52-21 30418876',
  city: 'Derby',
  country: 'GB',
  ...SEVERNSIDE,
}

/** Who BATCH-2207 pays, each in the one currency. */
// One row per line, so the seed reads as a table.
// prettier-ignore
const BATCH_PAYEES = {
  oakfield: { payee: 'Oakfield Catering', payeeAccount: '40-22-19 11847302', city: 'Leicester', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  pell: { payee: 'Pell & Rowe', payeeAccount: '60-83-71 22019845', city: 'York', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  viera: { payee: 'Viera Atelier SL', payeeAccount: 'ES91 2100 0418 4502 0005 1332', city: 'Valencia', country: 'ES', fromCurrency: 'EUR', currency: 'EUR' },
  hartley: { payee: 'Hartley Signs', payeeAccount: '20-59-42 73160458', city: 'Sheffield', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  dunmore: { payee: 'Dunmore Couriers', payeeAccount: '83-17-25 40092716', city: 'Glasgow', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  kessler: { payee: 'Kessler Druck GmbH', payeeAccount: 'DE85 3705 0299 1043 8827 16', city: 'Cologne', country: 'DE', fromCurrency: 'EUR', currency: 'EUR' },
  larkspur: { payee: 'Larkspur Cleaning', payeeAccount: '30-80-12 55274109', city: 'Reading', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  tannery: { payee: 'Tannery Row Studios', payeeAccount: '23-69-72 18830265', city: 'London', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  juniper: { payee: 'Juniper Freight Inc', payeeAccount: '7302284916', city: 'Newark', country: 'US', fromCurrency: 'USD', currency: 'USD' },
  cobalt: { payee: 'Cobalt Fixings', payeeAccount: '16-31-08 66419023', city: 'Birmingham', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  wren: { payee: 'Wren & Dale', payeeAccount: '40-47-33 90215587', city: 'Norwich', country: 'GB', fromCurrency: 'GBP', currency: 'GBP' },
  maison: { payee: 'Maison Aubert SARL', payeeAccount: 'FR14 2004 1010 0505 0001 3M02 606', city: 'Lille', country: 'FR', fromCurrency: 'EUR', currency: 'EUR' },
} as const

/** What BATCH-2207 holds: 48,920.00 GBP, 6,300.00 EUR and 2,840.00 USD, its first three as the canvas has them. */
// One row per line, so the seed reads as a table.
// prettier-ignore
const BATCH_PAYMENTS: BulkPayment['payments'] = [
  { ...BATCH_PAYEES.oakfield, amount: 1_240_00, reference: 'OC-1188' },
  { ...BATCH_PAYEES.pell, amount: 3_600_00, reference: 'PR-DEC' },
  { ...BATCH_PAYEES.viera, amount: 2_150_00, reference: 'VA-0931' },
  { ...BATCH_PAYEES.hartley, amount: 2_150_00, reference: 'HS-2204' },
  { ...BATCH_PAYEES.dunmore, amount: 1_890_00, reference: 'DC-7715' },
  { ...BATCH_PAYEES.kessler, amount: 1_480_00, reference: 'KD-3092' },
  { ...BATCH_PAYEES.larkspur, amount: 980_00, reference: 'LC-NOV' },
  { ...BATCH_PAYEES.tannery, amount: 7_500_00, reference: 'TR-Q4-1' },
  { ...BATCH_PAYEES.juniper, amount: 1_640_00, reference: 'JF-5518' },
  { ...BATCH_PAYEES.cobalt, amount: 4_320_00, reference: 'CF-8830' },
  { ...BATCH_PAYEES.wren, amount: 2_760_00, reference: 'WD-1406' },
  { ...BATCH_PAYEES.maison, amount: 1_720_00, reference: 'MA-0277' },
  { ...BATCH_PAYEES.oakfield, amount: 1_460_00, reference: 'OC-1203' },
  { ...BATCH_PAYEES.pell, amount: 2_980_00, reference: 'PR-DEC-2' },
  { ...BATCH_PAYEES.hartley, amount: 3_275_00, reference: 'HS-2219' },
  { ...BATCH_PAYEES.dunmore, amount: 2_145_00, reference: 'DC-7748' },
  { ...BATCH_PAYEES.viera, amount: 950_00, reference: 'VA-0944' },
  { ...BATCH_PAYEES.larkspur, amount: 980_00, reference: 'LC-DEC' },
  { ...BATCH_PAYEES.tannery, amount: 7_500_00, reference: 'TR-Q4-2' },
  { ...BATCH_PAYEES.juniper, amount: 1_200_00, reference: 'JF-5531' },
  { ...BATCH_PAYEES.cobalt, amount: 3_640_00, reference: 'CF-8847' },
  { ...BATCH_PAYEES.wren, amount: 2_500_00, reference: 'WD-1419' },
]

/**
 * Acme's 25 payments and its batch (spec: seed data), PAY-10469 up as the canvas's Payments board has them and last
 * updated as EntityDash has them. Every payment out in its ledger is one of these; PAY-10466, sent,
 * has no line there, as the ledger's 30 are the canvas's and the spec's. Then 5 each for Beta, Gamma,
 * Epsilon, Zeta and Delta (canvas EntityDash's variants; Gamma and Zeta follow the spec's seed notes). Money between
 * Beta and its sub-account Gamma moves as internal transfers, in the ledger, not as payments.
 */
// One row per line, so the seed reads as a table.
// prettier-ignore
const PAYMENTS: SeededPayment[] = [
  { id: 'PAY-10482', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payeeId: payees.NORTHWIND, payee: 'Northwind Traders Ltd', payeeAccount: 'GB33 NRTH 2045 7741 2398 76', city: 'Manchester', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 12_500_00, currency: 'GBP', reference: 'NW-2291', status: PAYMENT_STATUS.awaiting_approval, createdBy: SARA, createdAt: '2026-12-14T08:22:00Z', updatedAt: '2026-12-14T09:05:00Z' },
  { id: 'PAY-10481', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payeeId: payees.CORVO, payee: 'Corvo Logistics GmbH', payeeAccount: 'DE89 3704 0044 0532 0130 00', city: 'Hamburg', country: 'DE', ...HANSE, fromCurrency: 'EUR', amount: 2_100_00, currency: 'EUR', reference: 'INV 7781', status: PAYMENT_STATUS.awaiting_approval, createdBy: SARA, createdAt: '2026-12-14T08:10:00Z', updatedAt: '2026-12-14T08:10:00Z' },
  { id: 'PAY-10480', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, payeeId: payees.HALDEN, payee: 'Halden Print Co', payeeAccount: '20-45-77 41239876', city: 'Leeds', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 5_950_00, currency: 'GBP', reference: 'HP-1104', status: PAYMENT_STATUS.awaiting_approval, createdBy: SARA, createdAt: '2026-12-13T14:02:00Z', updatedAt: '2026-12-13T14:02:00Z' },
  { id: 'PAY-10479', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, payeeId: payees.ARDENT, payee: 'Ardent Studio Ltd', payeeAccount: '30-91-22 77120345', city: 'Bristol', country: 'GB', ...WESTWAY, fromCurrency: 'GBP', amount: 14_200_00, currency: 'GBP', reference: 'ARD-Q4-FEE', status: PAYMENT_STATUS.awaiting_approval, createdBy: ANDREW, createdAt: '2026-12-13T13:45:00Z', updatedAt: '2026-12-13T13:45:00Z' },
  { id: 'BATCH-2207', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.bulk, payee: 'December suppliers', amount: 48_920_00, currency: 'GBP', reference: 'DEC-SUPPLIERS', payments: BATCH_PAYMENTS, status: PAYMENT_STATUS.awaiting_approval, createdBy: SARA, createdAt: '2026-12-13T12:30:00Z', updatedAt: '2026-12-13T12:30:00Z' },
  { id: 'PAY-10478', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payeeId: payees.KESTREL, payee: 'Kestrel Facilities', payeeAccount: '40-11-62 90817263', city: 'London', country: 'GB', ...CROWNFIELD, fromCurrency: 'GBP', amount: 3_200_00, currency: 'GBP', reference: 'KF-DEC-RENT', status: PAYMENT_STATUS.scheduled, scheduledFor: '2026-12-31', createdBy: SARA, createdAt: '2026-12-13T11:20:00Z', updatedAt: '2026-12-13T11:48:00Z' },
  { id: 'PAY-10477', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, payee: 'Marlow & Finch LLP', payeeAccount: '83-06-08 55102947', city: 'Edinburgh', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 1_200_00, currency: 'GBP', reference: 'MF-LEGAL-11', status: PAYMENT_STATUS.failed, createdBy: SARA, createdAt: '2026-12-12T15:44:00Z', updatedAt: '2026-12-14T09:41:00Z' },
  { id: 'PAY-10476', entityId: ACME, accountId: CLIENTS, kind: PAYMENT_KIND.single, payee: 'Lumen Cloud Inc', payeeAccount: '4471992055', city: 'Austin', country: 'US', ...LONE_PINE, fromCurrency: 'USD', amount: 6_480_00, currency: 'USD', reference: 'LC-INV-889', status: PAYMENT_STATUS.scheduled, scheduledFor: '2026-12-28', createdBy: JAMES, createdAt: '2026-12-12T10:05:00Z', updatedAt: '2026-12-12T10:31:00Z' },
  { id: 'PAY-10475', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, ...OAKRIDGE, fromCurrency: 'GBP', amount: 870_00, currency: 'GBP', reference: 'OAK-5521', status: PAYMENT_STATUS.draft, createdBy: JAMES, createdAt: '2026-12-12T09:30:00Z', updatedAt: '2026-12-12T09:30:00Z' },
  { id: 'PAY-10474', entityId: ACME, accountId: CLIENTS, kind: PAYMENT_KIND.single, payeeId: payees.BRIGHTWATER, payee: 'Brightwater Media BV', payeeAccount: 'NL91 ABNA 0417 1643 00', city: 'Rotterdam', country: 'NL', ...POLDER, fromCurrency: 'EUR', amount: 1_150_00, currency: 'EUR', reference: 'BWM-2026-14', status: PAYMENT_STATUS.draft, createdBy: SARA, createdAt: '2026-12-11T16:12:00Z', updatedAt: '2026-12-11T16:12:00Z' },
  { id: 'PAY-10473', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, ...BLUEFIN, fromCurrency: 'GBP', amount: 4_750_00, currency: 'USD', reference: 'BF-SUB-DEC', status: PAYMENT_STATUS.processing, createdBy: SARA, createdAt: '2026-12-11T14:00:00Z', updatedAt: '2026-12-13T17:20:00Z' },
  { id: 'PAY-10472', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, payeeId: payees.ATELIER, payee: 'Atelier Rivière SARL', payeeAccount: 'FR76 3000 6000 0112 3456 7890 189', city: 'Lyon', country: 'FR', ...DEUX_RIVES, fromCurrency: 'EUR', amount: 7_400_00, currency: 'EUR', reference: 'AR-PO-3381', status: PAYMENT_STATUS.processing, createdBy: JAMES, createdAt: '2026-12-11T09:12:00Z', updatedAt: '2026-12-13T13:10:00Z' },
  { id: 'PAY-10471', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payeeId: payees.STRAITS, payee: 'Straits Marine Pte Ltd', payeeAccount: '0721 3390 4418', city: 'Singapore', country: 'SG', ...STRAITSGATE, fromCurrency: 'GBP', amount: 5_420_00, currency: 'SGD', reference: 'SM-0912', conversion: { sold: 3_201_12, rate: 1.693157, fee: 0 }, status: PAYMENT_STATUS.sent, createdBy: SARA, createdAt: '2026-12-10T15:05:00Z', updatedAt: '2026-12-13T15:05:00Z' },
  { id: 'PAY-10470', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payee: 'Harbourline Ltd', payeeAccount: '20-00-00 63918824', city: 'Southampton', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 9_800_00, currency: 'GBP', reference: 'HL-DEC-01', status: PAYMENT_STATUS.completed, createdBy: SARA, createdAt: '2026-12-10T10:44:00Z', updatedAt: '2026-12-10T10:45:00Z' },
  { id: 'PAY-10469', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payeeId: payees.SOUTHERN_CROSS, payee: 'Southern Cross Supplies Pty Ltd', payeeAccount: '0841 2290', city: 'Brisbane', country: 'AU', ...CORAL_COAST, fromCurrency: 'GBP', amount: 7_010_69, currency: 'AUD', reference: 'SC-1209', conversion: { sold: 3_632_48, rate: 1.93, fee: 15_00 }, status: PAYMENT_STATUS.completed, createdBy: SARA, createdAt: '2026-12-09T11:30:00Z', updatedAt: '2026-12-10T09:26:00Z' },
  // Approved and not yet sent: Vendors' pending GBP and EUR (canvas AccountDetail).
  { id: 'PAY-10468', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payee: 'Kestrel Freight Ltd', payeeAccount: '40-11-62 73350914', city: 'Felixstowe', country: 'GB', ...CROWNFIELD, fromCurrency: 'GBP', amount: 12_500_00, currency: 'GBP', reference: 'KFR-2208', status: PAYMENT_STATUS.approved, createdBy: SARA, createdAt: '2026-12-09T10:15:00Z', updatedAt: '2026-12-11T16:30:00Z' },
  { id: 'PAY-10467', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payee: 'Brandt Verpackung GmbH', payeeAccount: 'DE88 2004 1155 0182 7364 50', city: 'Bremen', country: 'DE', ...HANSE, fromCurrency: 'EUR', amount: 2_100_00, currency: 'EUR', reference: 'BV-60417', status: PAYMENT_STATUS.approved, createdBy: JAMES, createdAt: '2026-12-09T09:40:00Z', updatedAt: '2026-12-11T14:15:00Z' },
  { id: 'PAY-10466', entityId: ACME, accountId: CLIENTS, kind: PAYMENT_KIND.single, payeeId: payees.AL_NOOR, payee: 'Al Noor Trading LLC', payeeAccount: 'AE07 0331 2345 6789 0123 456', city: 'Dubai', country: 'AE', ...AL_WAHA, fromCurrency: 'AED', amount: 18_400_00, currency: 'AED', reference: 'ANT-0447', purposeCode: PURPOSE_CODE.GDDS, status: PAYMENT_STATUS.sent, createdBy: SARA, createdAt: '2026-12-08T16:20:00Z', updatedAt: '2026-12-11T08:35:00Z' },
  { id: 'PAY-10465', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, ...FERNHILL, fromCurrency: 'GBP', amount: 4_250_00, currency: 'GBP', reference: 'FDS-1124', status: PAYMENT_STATUS.completed, createdBy: JAMES, createdAt: '2026-12-08T09:50:00Z', updatedAt: '2026-12-08T10:30:00Z' },
  { id: 'PAY-10464', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payee: 'Abbot Packaging Ltd', payeeAccount: '23-18-40 60277315', city: 'Coventry', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 4_120_00, currency: 'GBP', reference: 'AP-3390', status: PAYMENT_STATUS.completed, createdBy: SARA, createdAt: '2026-12-07T09:15:00Z', updatedAt: '2026-12-07T10:30:00Z' },
  { id: 'PAY-10463', entityId: ACME, accountId: CLIENTS, kind: PAYMENT_KIND.single, payee: 'Jansen Techniek BV', payeeAccount: 'NL25 INGB 0004 8271 63', city: 'Utrecht', country: 'NL', ...POLDER, fromCurrency: 'EUR', amount: 2_680_00, currency: 'EUR', reference: 'JT-90215', status: PAYMENT_STATUS.failed, createdBy: JAMES, createdAt: '2026-12-04T13:25:00Z', updatedAt: '2026-12-04T15:10:00Z' },
  { id: 'PAY-10462', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, payee: 'Solent Events Ltd', payeeAccount: '30-64-18 29940571', city: 'Portsmouth', country: 'GB', ...WESTWAY, fromCurrency: 'GBP', amount: 8_900_00, currency: 'GBP', reference: 'SE-XMAS-26', status: PAYMENT_STATUS.rejected, createdBy: SARA, createdAt: '2026-12-03T11:40:00Z', updatedAt: '2026-12-03T16:05:00Z' },
  { id: 'PAY-10461', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, ...OAKRIDGE, fromCurrency: 'GBP', amount: 1_340_00, currency: 'GBP', reference: 'OAK-5478', status: PAYMENT_STATUS.cancelled, createdBy: SARA, createdAt: '2026-12-02T14:30:00Z', updatedAt: '2026-12-02T14:52:00Z' },
  { id: 'PAY-10460', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, ...BLUEFIN, fromCurrency: 'USD', amount: 4_750_00, currency: 'USD', reference: 'BF-SUB-NOV', status: PAYMENT_STATUS.completed, createdBy: SARA, createdAt: '2026-12-01T10:02:00Z', updatedAt: '2026-12-01T11:20:00Z' },
  { id: 'PAY-10459', entityId: ACME, accountId: VENDORS, kind: PAYMENT_KIND.single, payee: 'Tidewell Marine Ltd', payeeAccount: '54-30-07 18826403', city: 'Plymouth', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 2_275_00, currency: 'GBP', reference: 'TM-3316', status: PAYMENT_STATUS.failed, createdBy: JAMES, createdAt: '2026-12-01T09:05:00Z', updatedAt: '2026-12-01T09:48:00Z' },
  { id: 'PAY-10458', entityId: ACME, accountId: CONTRACTORS, kind: PAYMENT_KIND.single, ...FERNHILL, fromCurrency: 'GBP', amount: 3_900_00, currency: 'GBP', reference: 'FDS-1098', status: PAYMENT_STATUS.completed, createdBy: JAMES, createdAt: '2026-11-30T09:30:00Z', updatedAt: '2026-11-30T10:15:00Z' },
  { id: 'PAY-20118', entityId: BETA, accountId: BETA_OPERATIONS, kind: PAYMENT_KIND.single, payee: 'Kelso Engineering Ltd', payeeAccount: '83-22-10 40917756', city: 'Kelso', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 18_400_00, currency: 'GBP', reference: 'KE-4471', status: PAYMENT_STATUS.completed, createdBy: HELEN, createdAt: '2026-12-14T09:10:00Z', updatedAt: '2026-12-14T10:02:00Z' },
  { id: 'PAY-20117', entityId: BETA, accountId: BETA_OPERATIONS, kind: PAYMENT_KIND.single, payee: 'Ostra Metals SA', payeeAccount: 'ES93 2095 1234 5610 2837 4650', city: 'Bilbao', country: 'ES', ...MARISOL, fromCurrency: 'EUR', amount: 9_250_00, currency: 'EUR', reference: 'OM-2290', status: PAYMENT_STATUS.sent, createdBy: HELEN, createdAt: '2026-12-13T14:25:00Z', updatedAt: '2026-12-13T16:40:00Z' },
  { id: 'PAY-20114', entityId: BETA, accountId: BETA_PAYROLL, kind: PAYMENT_KIND.single, payee: 'Pinecrest Payroll', payeeAccount: '40-02-71 55318820', city: 'Leeds', country: 'GB', ...CROWNFIELD, fromCurrency: 'GBP', amount: 126_300_00, currency: 'GBP', reference: 'PAYROLL-DEC', status: PAYMENT_STATUS.completed, createdBy: HELEN, createdAt: '2026-12-11T16:45:00Z', updatedAt: '2026-12-12T08:00:00Z' },
  { id: 'PAY-20112', entityId: BETA, accountId: BETA_OPERATIONS, kind: PAYMENT_KIND.single, payee: 'Lindqvist AB', payeeAccount: 'SE97 6000 0000 0007 3184 6529', city: 'Gothenburg', country: 'SE', ...NORRLAND, fromCurrency: 'SEK', amount: 72_000_00, currency: 'SEK', reference: 'LQ-7702', status: PAYMENT_STATUS.processing, createdBy: HELEN, createdAt: '2026-12-11T13:30:00Z', updatedAt: '2026-12-11T14:22:00Z' },
  { id: 'PAY-20110', entityId: BETA, accountId: BETA_OPERATIONS, kind: PAYMENT_KIND.single, payee: 'Harrow Steel Ltd', payeeAccount: '20-71-63 80125594', city: 'Sheffield', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 21_600_00, currency: 'GBP', reference: 'HS-1140', status: PAYMENT_STATUS.completed, createdBy: HELEN, createdAt: '2026-12-10T10:05:00Z', updatedAt: '2026-12-10T11:20:00Z' },
  { id: 'PAY-20210', entityId: GAMMA, accountId: GAMMA_CLIENT_FUNDS, kind: PAYMENT_KIND.single, payee: 'Harbour Client Trust', payeeAccount: '60-14-29 31770468', city: 'London', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 12_000_00, currency: 'GBP', reference: 'HCT-0412', status: PAYMENT_STATUS.completed, createdBy: HELEN, createdAt: '2026-12-13T14:40:00Z', updatedAt: '2026-12-13T15:30:00Z' },
  { id: 'PAY-20209', entityId: GAMMA, accountId: GAMMA_OPERATING, kind: PAYMENT_KIND.single, payee: 'Vasquez & Ortega SL', payeeAccount: 'ES89 0049 1500 0528 1009 3847', city: 'Madrid', country: 'ES', ...MARISOL, fromCurrency: 'EUR', amount: 8_400_00, currency: 'EUR', reference: 'VO-2026-88', status: PAYMENT_STATUS.sent, createdBy: HELEN, createdAt: '2026-12-13T10:15:00Z', updatedAt: '2026-12-13T11:05:00Z' },
  { id: 'PAY-20205', entityId: GAMMA, accountId: GAMMA_OPERATING, kind: PAYMENT_KIND.single, payee: 'Fenwick Advisory Ltd', payeeAccount: '20-45-12 66093381', city: 'Newcastle', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 3_750_00, currency: 'GBP', reference: 'FA-1187', status: PAYMENT_STATUS.completed, createdBy: HELEN, createdAt: '2026-12-10T15:35:00Z', updatedAt: '2026-12-10T16:20:00Z' },
  { id: 'PAY-20204', entityId: GAMMA, accountId: GAMMA_OPERATING, kind: PAYMENT_KIND.single, payee: 'Moreau Conseil SARL', payeeAccount: 'FR88 1450 8000 7041 9283 7465 129', city: 'Paris', country: 'FR', ...DEUX_RIVES, fromCurrency: 'EUR', amount: 1_980_00, currency: 'EUR', reference: 'MC-3305', status: PAYMENT_STATUS.processing, createdBy: HELEN, createdAt: '2026-12-10T09:20:00Z', updatedAt: '2026-12-10T10:12:00Z' },
  { id: 'PAY-20202', entityId: GAMMA, accountId: GAMMA_OPERATING, kind: PAYMENT_KIND.single, payee: 'Calder Legal LLP', payeeAccount: '40-33-08 17452290', city: 'Leeds', country: 'GB', ...CROWNFIELD, fromCurrency: 'GBP', amount: 2_200_00, currency: 'GBP', reference: 'CL-0918', status: PAYMENT_STATUS.completed, createdBy: HELEN, createdAt: '2026-12-09T14:15:00Z', updatedAt: '2026-12-09T15:10:00Z' },
  { id: 'PAY-20330', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, kind: PAYMENT_KIND.single, payee: 'Client 40218 · Halvorsen', payeeAccount: '20-18-54 90233617', city: 'London', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 2_450_00, currency: 'GBP', reference: 'WD-40218', status: PAYMENT_STATUS.completed, createdBy: RAVI, createdAt: '2026-12-14T10:30:00Z', updatedAt: '2026-12-14T11:05:00Z' },
  { id: 'PAY-20329', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, kind: PAYMENT_KIND.single, payee: 'Client 40112 · Ruiz Prado', payeeAccount: 'ES41 0182 2370 4702 0155 6677', city: 'Seville', country: 'ES', ...MARISOL, fromCurrency: 'EUR', amount: 780_00, currency: 'EUR', reference: 'WD-40112', status: PAYMENT_STATUS.completed, createdBy: RAVI, createdAt: '2026-12-14T10:12:00Z', updatedAt: '2026-12-14T10:48:00Z' },
  { id: 'PAY-20327', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, kind: PAYMENT_KIND.single, payee: 'Client 39987 · Nakamura', payeeAccount: '6620184473', city: 'Seattle', country: 'US', ...LONE_PINE, fromCurrency: 'USD', amount: 1_200_00, currency: 'USD', reference: 'WD-39987', status: PAYMENT_STATUS.sent, createdBy: RAVI, createdAt: '2026-12-14T08:50:00Z', updatedAt: '2026-12-14T09:30:00Z' },
  { id: 'PAY-20326', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, kind: PAYMENT_KIND.single, payee: 'Client 40301 · O’Neill', payeeAccount: '77-29-16 48805132', city: 'Glasgow', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 3_900_00, currency: 'GBP', reference: 'WD-40301', status: PAYMENT_STATUS.processing, createdBy: RAVI, createdAt: '2026-12-13T17:40:00Z', updatedAt: '2026-12-13T18:12:00Z' },
  { id: 'PAY-20324', entityId: EPSILON, accountId: EPSILON_CLIENT_MONEY, kind: PAYMENT_KIND.single, payee: 'Card scheme settlement', payeeAccount: '30-00-09 72216640', city: 'London', country: 'GB', ...WESTWAY, fromCurrency: 'GBP', amount: 412_880_00, currency: 'GBP', reference: 'CS-2026-1213', status: PAYMENT_STATUS.completed, createdBy: RAVI, createdAt: '2026-12-12T17:30:00Z', updatedAt: '2026-12-13T06:00:00Z' },
  { id: 'PAY-20415', entityId: ZETA, accountId: ZETA_HOLDINGS, kind: PAYMENT_KIND.single, payee: 'Northgate Fund Admin', payeeAccount: '16-40-55 20958871', city: 'London', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 24_000_00, currency: 'GBP', reference: 'NFA-Q4', status: PAYMENT_STATUS.completed, createdBy: JULIA, createdAt: '2026-12-09T13:05:00Z', updatedAt: '2026-12-09T14:20:00Z' },
  { id: 'PAY-20414', entityId: ZETA, accountId: ZETA_HOLDINGS, kind: PAYMENT_KIND.single, payee: 'Kestrel Partners LP', payeeAccount: '5518073926', city: 'New York', country: 'US', ...LONE_PINE, fromCurrency: 'USD', amount: 150_000_00, currency: 'USD', reference: 'KP-CALL-7', status: PAYMENT_STATUS.completed, createdBy: JULIA, createdAt: '2026-12-07T15:30:00Z', updatedAt: '2026-12-08T10:00:00Z' },
  { id: 'PAY-20412', entityId: ZETA, accountId: ZETA_HOLDINGS, kind: PAYMENT_KIND.single, payee: 'Alder Custody AG', payeeAccount: 'CH93 0076 2011 6238 5295 7', city: 'Zurich', country: 'CH', ...ALPENRAND, fromCurrency: 'CHF', amount: 18_500_00, currency: 'CHF', reference: 'AC-FEE-Q4', status: PAYMENT_STATUS.sent, createdBy: JULIA, createdAt: '2026-12-05T14:10:00Z', updatedAt: '2026-12-05T15:45:00Z' },
  { id: 'PAY-20411', entityId: ZETA, accountId: ZETA_DISTRIBUTIONS, kind: PAYMENT_KIND.single, payee: 'HMRC', payeeAccount: '62-90-14 30057716', city: 'London', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 36_210_00, currency: 'GBP', reference: 'VAT-Q3', status: PAYMENT_STATUS.completed, createdBy: JULIA, createdAt: '2026-11-30T16:20:00Z', updatedAt: '2026-12-01T09:00:00Z' },
  { id: 'PAY-20409', entityId: ZETA, accountId: ZETA_HOLDINGS, kind: PAYMENT_KIND.single, payee: 'Wexford Audit LLP', payeeAccount: '23-05-80 94471263', city: 'Bristol', country: 'GB', ...SEVERNSIDE, fromCurrency: 'GBP', amount: 9_600_00, currency: 'GBP', reference: 'WA-2026-31', status: PAYMENT_STATUS.completed, createdBy: JULIA, createdAt: '2026-11-28T10:15:00Z', updatedAt: '2026-11-28T11:30:00Z' },
  { id: 'PAY-19876', entityId: DELTA, accountId: DELTA_MAIN, kind: PAYMENT_KIND.single, ...ARDEN, fromCurrency: 'GBP', amount: 6_240_00, currency: 'GBP', reference: 'AS-7731', status: PAYMENT_STATUS.completed, createdBy: ANDREW, createdAt: '2026-10-28T14:20:00Z', updatedAt: '2026-10-28T15:10:00Z' },
  { id: 'PAY-19875', entityId: DELTA, accountId: DELTA_MAIN, kind: PAYMENT_KIND.single, payee: 'Final balance transfer', payeeAccount: '40-51-37 60028419', city: 'Reading', country: 'GB', ...CROWNFIELD, fromCurrency: 'GBP', amount: 81_955_40, currency: 'GBP', reference: 'CLOSURE', status: PAYMENT_STATUS.completed, createdBy: ANDREW, createdAt: '2026-10-27T11:15:00Z', updatedAt: '2026-10-27T12:00:00Z' },
  { id: 'PAY-19871', entityId: DELTA, accountId: DELTA_MAIN, kind: PAYMENT_KIND.single, payee: 'Rhine Tools GmbH', payeeAccount: 'DE28 3006 0601 0027 3645 18', city: 'Düsseldorf', country: 'DE', ...HANSE, fromCurrency: 'EUR', amount: 3_100_00, currency: 'EUR', reference: 'RT-55102', status: PAYMENT_STATUS.completed, createdBy: ANDREW, createdAt: '2026-10-22T08:55:00Z', updatedAt: '2026-10-22T09:44:00Z' },
  { id: 'PAY-19866', entityId: DELTA, accountId: DELTA_MAIN, kind: PAYMENT_KIND.single, ...ARDEN, fromCurrency: 'GBP', amount: 5_980_00, currency: 'GBP', reference: 'AS-7698', status: PAYMENT_STATUS.completed, createdBy: ANDREW, createdAt: '2026-10-14T10:40:00Z', updatedAt: '2026-10-14T11:31:00Z' },
  { id: 'PAY-19860', entityId: DELTA, accountId: DELTA_MAIN, kind: PAYMENT_KIND.single, payee: 'Halcyon Office Ltd', payeeAccount: '20-66-94 35710082', city: 'Reading', country: 'GB', ...NORTHBANK, fromCurrency: 'GBP', amount: 1_450_00, currency: 'GBP', reference: 'HO-OCT', status: PAYMENT_STATUS.completed, createdBy: ANDREW, createdAt: '2026-10-07T08:05:00Z', updatedAt: '2026-10-07T08:52:00Z' },
]

export const SEED_PAYMENTS = PAYMENTS.map(withHistory)
