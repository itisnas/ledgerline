import type { Country } from '@/api/contract'

type CountryInfo = { short: string; diallingCode: string; flag: string }

/** The countries the app offers, with their dialling codes. Flags are drawn in CSS (src/index.css). */
export const COUNTRIES: Record<Country, CountryInfo> = {
  'United Kingdom': { short: 'UK', diallingCode: '+44', flag: 'flag-gbp' },
  Ireland: { short: 'IE', diallingCode: '+353', flag: 'flag-ie' },
  France: { short: 'FR', diallingCode: '+33', flag: 'flag-fr' },
  Germany: { short: 'DE', diallingCode: '+49', flag: 'flag-de' },
  'United States': { short: 'US', diallingCode: '+1', flag: 'flag-usd' },
}

/** The dialling codes, as a phone field lists them, e.g. "+44 UK". */
export const DIALLING_CODES = Object.values(COUNTRIES).map(({ short, diallingCode, flag }) => ({ value: diallingCode, label: `${diallingCode} ${short}`, flag }))
