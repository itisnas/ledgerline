import type { Country } from '@/api/contract'

type CountryInfo = { short: string; diallingCode: string; flag: string }

/** The countries the app offers, with their dialling codes. Flags are drawn in CSS (src/index.css). */
export const COUNTRIES: Record<Country, CountryInfo> = {
  'United Kingdom': { short: 'UK', diallingCode: '+44', flag: 'flag-gbp' },
  Australia: { short: 'AU', diallingCode: '+61', flag: 'flag-aud' },
  China: { short: 'CN', diallingCode: '+86', flag: 'flag-cny' },
  Denmark: { short: 'DK', diallingCode: '+45', flag: 'flag-dkk' },
  France: { short: 'FR', diallingCode: '+33', flag: 'flag-fr' },
  Germany: { short: 'DE', diallingCode: '+49', flag: 'flag-de' },
  'Hong Kong': { short: 'HK', diallingCode: '+852', flag: 'flag-hkd' },
  Ireland: { short: 'IE', diallingCode: '+353', flag: 'flag-ie' },
  Japan: { short: 'JP', diallingCode: '+81', flag: 'flag-jpy' },
  'New Zealand': { short: 'NZ', diallingCode: '+64', flag: 'flag-nzd' },
  Norway: { short: 'NO', diallingCode: '+47', flag: 'flag-nok' },
  Singapore: { short: 'SG', diallingCode: '+65', flag: 'flag-sgd' },
  Sweden: { short: 'SE', diallingCode: '+46', flag: 'flag-sek' },
  Switzerland: { short: 'CH', diallingCode: '+41', flag: 'flag-chf' },
  'United Arab Emirates': { short: 'AE', diallingCode: '+971', flag: 'flag-aed' },
  'United States': { short: 'US', diallingCode: '+1', flag: 'flag-usd' },
}

/** The dialling codes, as a phone field lists them, e.g. "+44 UK". */
export const DIALLING_CODES = Object.values(COUNTRIES).map(({ short, diallingCode, flag }) => ({ value: diallingCode, label: `${diallingCode} ${short}`, flag }))
