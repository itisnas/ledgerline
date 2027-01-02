import { PAYEE_TYPE } from '@/contract'
import type { SavedPayee } from '@/domain/banking/payees'
import { ACME } from './entity-ids'

// Every seeded payee's id, which its payments name it by.
export const NORTHWIND = 'pye_q7m2xk4d'
export const CORVO = 'pye_w3t9bz6h'
export const HALDEN = 'pye_e8r5nv1j'
export const ARDENT = 'pye_y4c7gs2p'
export const KESTREL = 'pye_u9f3ml8a'
export const BRIGHTWATER = 'pye_i2h6tq5w'
export const BLUEFIN = 'pye_o5k1dc9r'
export const ATELIER = 'pye_p8v4jx3n'
export const STRAITS = 'pye_a6z2re7b'
export const SOUTHERN_CROSS = 'pye_s1n8yu4f'
export const AL_NOOR = 'pye_d7b5wo2k'
const MEI_LIN = 'pye_f3g9hi6c'

/** Acme's payees (canvas Payees). */
// One row per line, so the seed reads as a table.
// prettier-ignore
export const SEED_PAYEES: SavedPayee[] = [
  { id: NORTHWIND, entityId: ACME, name: 'Northwind Traders Ltd', type: PAYEE_TYPE.business, country: 'GB', currency: 'GBP', account: '20-45-77 41239876' },
  { id: CORVO, entityId: ACME, name: 'Corvo Logistics GmbH', type: PAYEE_TYPE.business, country: 'DE', currency: 'EUR', account: 'DE89 3704 0044 0532 0130 00' },
  { id: HALDEN, entityId: ACME, name: 'Halden Print Co', type: PAYEE_TYPE.business, country: 'GB', currency: 'GBP', account: '20-45-77 41239876' },
  { id: ARDENT, entityId: ACME, name: 'Ardent Studio Ltd', type: PAYEE_TYPE.business, country: 'GB', currency: 'GBP', account: '30-91-22 77120345' },
  { id: KESTREL, entityId: ACME, name: 'Kestrel Facilities', type: PAYEE_TYPE.business, country: 'GB', currency: 'GBP', account: '40-11-62 90817263' },
  { id: BRIGHTWATER, entityId: ACME, name: 'Brightwater Media BV', type: PAYEE_TYPE.business, country: 'NL', currency: 'EUR', account: 'NL91 ABNA 0417 1643 00' },
  { id: BLUEFIN, entityId: ACME, name: 'Bluefin Software Inc', type: PAYEE_TYPE.business, country: 'US', currency: 'USD', account: '8830215567' },
  { id: ATELIER, entityId: ACME, name: 'Atelier Rivière SARL', type: PAYEE_TYPE.business, country: 'FR', currency: 'EUR', account: 'FR76 3000 6000 0112 3456 7890 189' },
  { id: STRAITS, entityId: ACME, name: 'Straits Marine Pte Ltd', type: PAYEE_TYPE.business, country: 'SG', currency: 'SGD', account: '0721 3390 4418' },
  { id: SOUTHERN_CROSS, entityId: ACME, name: 'Southern Cross Supplies Pty Ltd', type: PAYEE_TYPE.business, country: 'AU', currency: 'AUD', account: '0841 2290' },
  { id: AL_NOOR, entityId: ACME, name: 'Al Noor Trading LLC', type: PAYEE_TYPE.business, country: 'AE', currency: 'AED', account: 'AE07 0331 2345 6789 0123 456' },
  { id: MEI_LIN, entityId: ACME, name: 'Mei Lin', type: PAYEE_TYPE.individual, country: 'CN', currency: 'CNY', account: '6217 0034 5518 2207' },
]
