import type { Country } from '@/contract'

type CountryInfo = { name: string; short: string; diallingCode: string; flag: string; nationality: string }

/**
 * The countries the app offers: their names, dialling codes and what their people are called. Flags are drawn in CSS
 * (src/web/styles/flags.css).
 */
export const COUNTRIES: Record<Country, CountryInfo> = {
  GB: { name: 'United Kingdom', short: 'UK', diallingCode: '+44', flag: 'flag-gbp', nationality: 'British' },
  AU: { name: 'Australia', short: 'AU', diallingCode: '+61', flag: 'flag-aud', nationality: 'Australian' },
  CN: { name: 'China', short: 'CN', diallingCode: '+86', flag: 'flag-cny', nationality: 'Chinese' },
  DK: { name: 'Denmark', short: 'DK', diallingCode: '+45', flag: 'flag-dkk', nationality: 'Danish' },
  FR: { name: 'France', short: 'FR', diallingCode: '+33', flag: 'flag-fr', nationality: 'French' },
  DE: { name: 'Germany', short: 'DE', diallingCode: '+49', flag: 'flag-de', nationality: 'German' },
  HK: { name: 'Hong Kong', short: 'HK', diallingCode: '+852', flag: 'flag-hkd', nationality: 'Hongkonger' },
  IE: { name: 'Ireland', short: 'IE', diallingCode: '+353', flag: 'flag-ie', nationality: 'Irish' },
  JP: { name: 'Japan', short: 'JP', diallingCode: '+81', flag: 'flag-jpy', nationality: 'Japanese' },
  NZ: { name: 'New Zealand', short: 'NZ', diallingCode: '+64', flag: 'flag-nzd', nationality: 'New Zealander' },
  NO: { name: 'Norway', short: 'NO', diallingCode: '+47', flag: 'flag-nok', nationality: 'Norwegian' },
  SG: { name: 'Singapore', short: 'SG', diallingCode: '+65', flag: 'flag-sgd', nationality: 'Singaporean' },
  SE: { name: 'Sweden', short: 'SE', diallingCode: '+46', flag: 'flag-sek', nationality: 'Swedish' },
  CH: { name: 'Switzerland', short: 'CH', diallingCode: '+41', flag: 'flag-chf', nationality: 'Swiss' },
  AE: { name: 'United Arab Emirates', short: 'AE', diallingCode: '+971', flag: 'flag-aed', nationality: 'Emirati' },
  US: { name: 'United States', short: 'US', diallingCode: '+1', flag: 'flag-usd', nationality: 'American' },
}

/** The dialling codes, as a phone field lists them, e.g. "+44 UK". */
export const DIALLING_CODES = Object.values(COUNTRIES).map(({ short, diallingCode, flag }) => ({
  value: diallingCode,
  label: `${diallingCode} ${short}`,
  flag,
}))
