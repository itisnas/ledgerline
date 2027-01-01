import {
  SECTION_STATUS,
  COMPANY_SEARCH_LIMIT,
  COMPANY_SEARCH_MIN,
  COUNTRY,
  CompanyDetailsAnswers,
  DETAILS_SOURCE,
  type Country,
  type RegisteredCompany,
  type SectionStatus,
} from '@/contract'
import type { FieldProblem } from '../field-problem'
import { includesText } from '../includes-text'

export type CompanyField = keyof CompanyDetailsAnswers

type Check = { field: CompanyField; message: string; fails: (answers: CompanyDetailsAnswers) => boolean }

const isBlank = (value: string | undefined) => !value?.trim()
const isEntered = (answers: CompanyDetailsAnswers) => answers.source === DETAILS_SOURCE.entered

/** A full web address: http or https, and a host with a dot in it. */
function isWebAddress(value: string) {
  if (!URL.canParse(value)) return false

  const url = new URL(value)

  return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.')
}

/** Not after today: a company can't have been incorporated yet. */
function isFutureDate(value: string) {
  return Date.parse(value) > Date.now()
}

/** Between 6 and 15 digits, ignoring spaces, dashes and brackets. */
function isPhoneNumber(value: string | undefined) {
  return /^[\d\s()-]+$/.test(value ?? '') && /^\d{6,15}$/.test((value ?? '').replace(/\D/g, ''))
}

/** Every rule the section's answers must meet, in the order the page asks them. */
const CHECKS: Check[] = [
  { field: 'country', message: 'Choose the country the company is registered in', fails: (a) => !a.country },
  {
    field: 'source',
    message: 'Find your company on Companies House, or enter its details yourself',
    fails: (a) => !a.source,
  },
  { field: 'legalName', message: 'Enter the company’s legal name', fails: (a) => isEntered(a) && isBlank(a.legalName) },
  {
    field: 'companyNumber',
    message: 'Enter the company number',
    fails: (a) => isEntered(a) && isBlank(a.companyNumber),
  },
  {
    field: 'incorporatedOn',
    message: 'Enter the date the company was incorporated',
    fails: (a) => isEntered(a) && !a.incorporatedOn,
  },
  {
    field: 'incorporatedOn',
    message: 'Enter the date the company was incorporated, which can’t be in the future',
    fails: (a) => isEntered(a) && isFutureDate(a.incorporatedOn ?? ''),
  },
  {
    field: 'registeredAddress',
    message: 'Enter the registered address',
    fails: (a) => isEntered(a) && isBlank(a.registeredAddress),
  },
  {
    field: 'tradingAddress',
    message: 'Enter the address the business trades from',
    fails: (a) => a.tradingAddressSame === false && isBlank(a.tradingAddress),
  },
  {
    field: 'website',
    message: 'Enter a full web address, like https://www.example.co.uk',
    fails: (a) => !isBlank(a.website) && !isWebAddress(a.website ?? ''),
  },
  {
    field: 'phoneNumber',
    message: 'Enter a phone number we can reach the business on',
    fails: (a) => !isPhoneNumber(a.phoneNumber),
  },
]

/** What the answers still need before the section is complete. */
export function companyDetailsProblems(answers: CompanyDetailsAnswers): FieldProblem<CompanyField>[] {
  return CHECKS.filter((check) => check.fails(answers)).map(({ field, message }) => ({ field, message }))
}

/** A country's answer, and outside the United Kingdom, which has the only register, that the details are entered. */
export function answersForCountry(country: Country): CompanyDetailsAnswers {
  return country === COUNTRY.GB ? { country } : { country, source: DETAILS_SOURCE.entered }
}

/**
 * The answers as they are kept: blanks dropped, a trading address only when it isn't the registered
 * one, a dialling code only with a number. Outside the United Kingdom there is no register to search.
 */
export function applicableCompanyDetails(answers: CompanyDetailsAnswers): CompanyDetailsAnswers {
  const kept: CompanyDetailsAnswers = { ...answers }
  if (kept.country) Object.assign(kept, answersForCountry(kept.country))
  if (kept.tradingAddressSame !== false) delete kept.tradingAddress
  if (isBlank(kept.phoneNumber)) delete kept.phoneCode
  const answered = Object.entries(kept).filter(
    ([, value]) => value !== undefined && (typeof value !== 'string' || value.trim() !== ''),
  )

  return CompanyDetailsAnswers.parse(Object.fromEntries(answered))
}

export function companyDetailsStatus(answers: CompanyDetailsAnswers): SectionStatus {
  if (Object.keys(applicableCompanyDetails(answers)).length === 0) return SECTION_STATUS.not_started

  return companyDetailsProblems(answers).length === 0 ? SECTION_STATUS.complete : SECTION_STATUS.in_progress
}

/** The questions on screen whose answers differ from the saved ones. The dialling code goes with the number. */
export function changedCompanyDetails(on: CompanyDetailsAnswers, saved: CompanyDetailsAnswers): CompanyField[] {
  const shown = CompanyDetailsAnswers.keyof().options.filter((field) => field !== 'phoneCode' && field !== 'source')

  return shown.filter(
    (field) => on[field] !== saved[field] || (field === 'phoneNumber' && on.phoneCode !== saved.phoneCode),
  )
}

/** The registered details a pick from Companies House fills in: the register's, never the client's. */
export function registeredDetails(company: RegisteredCompany): CompanyDetailsAnswers {
  const { companyNumber, legalName, incorporatedOn, sicCode, registeredAddress } = company

  return {
    country: COUNTRY.GB,
    source: DETAILS_SOURCE.companies_house,
    companyNumber,
    legalName,
    incorporatedOn,
    sicCode,
    registeredAddress,
  }
}

/**
 * Companies whose name contains the search, or whose number starts with it, at most COMPANY_SEARCH_LIMIT.
 * Fewer letters than COMPANY_SEARCH_MIN match too much, so are refused.
 */
export function searchRegister(
  register: readonly RegisteredCompany[],
  search: string,
): RegisteredCompany[] | 'too short' {
  const query = search.trim()
  if (query.length < COMPANY_SEARCH_MIN) return 'too short'

  const matches = (company: RegisteredCompany) =>
    includesText(company.legalName, query) || company.companyNumber.startsWith(query)

  return register.filter(matches).slice(0, COMPANY_SEARCH_LIMIT)
}
