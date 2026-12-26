import type { Country } from '@/contract'

type CountryInfo = { short: string; diallingCode: string; flag: string; nationality: string }

/**
 * The countries the app offers, with their dialling codes and what their people are called. Flags are drawn in CSS
 * (src/web/styles/flags.css).
 */
export const COUNTRIES: Record<Country, CountryInfo> = {
  'United Kingdom': { short: 'UK', diallingCode: '+44', flag: 'flag-gbp', nationality: 'British' },
  Australia: { short: 'AU', diallingCode: '+61', flag: 'flag-aud', nationality: 'Australian' },
  China: { short: 'CN', diallingCode: '+86', flag: 'flag-cny', nationality: 'Chinese' },
  Denmark: { short: 'DK', diallingCode: '+45', flag: 'flag-dkk', nationality: 'Danish' },
  France: { short: 'FR', diallingCode: '+33', flag: 'flag-fr', nationality: 'French' },
  Germany: { short: 'DE', diallingCode: '+49', flag: 'flag-de', nationality: 'German' },
  'Hong Kong': { short: 'HK', diallingCode: '+852', flag: 'flag-hkd', nationality: 'Hongkonger' },
  Ireland: { short: 'IE', diallingCode: '+353', flag: 'flag-ie', nationality: 'Irish' },
  Japan: { short: 'JP', diallingCode: '+81', flag: 'flag-jpy', nationality: 'Japanese' },
  'New Zealand': { short: 'NZ', diallingCode: '+64', flag: 'flag-nzd', nationality: 'New Zealander' },
  Norway: { short: 'NO', diallingCode: '+47', flag: 'flag-nok', nationality: 'Norwegian' },
  Singapore: { short: 'SG', diallingCode: '+65', flag: 'flag-sgd', nationality: 'Singaporean' },
  Sweden: { short: 'SE', diallingCode: '+46', flag: 'flag-sek', nationality: 'Swedish' },
  Switzerland: { short: 'CH', diallingCode: '+41', flag: 'flag-chf', nationality: 'Swiss' },
  'United Arab Emirates': { short: 'AE', diallingCode: '+971', flag: 'flag-aed', nationality: 'Emirati' },
  'United States': { short: 'US', diallingCode: '+1', flag: 'flag-usd', nationality: 'American' },
}

/** The dialling codes, as a phone field lists them, e.g. "+44 UK". */
export const DIALLING_CODES = Object.values(COUNTRIES).map(({ short, diallingCode, flag }) => ({
  value: diallingCode,
  label: `${diallingCode} ${short}`,
  flag,
}))
