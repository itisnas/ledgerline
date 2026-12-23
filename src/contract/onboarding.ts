import { z } from 'zod'

export const BusinessKind = z
  .enum([
    'Private limited company',
    'Public limited company',
    'LLP or partnership',
    'Sole trader',
    'Fintech',
    'Fund or holding company',
  ])
  .describe('The radio cards in Entity type. A fintech’s licence type completes its EntityKind.')
export type BusinessKind = z.infer<typeof BusinessKind>

export const LicenceType = z.enum([
  'Payment institution (PSP)',
  'E-money institution (EMI)',
  'Money service business (MSB)',
])
export type LicenceType = z.infer<typeof LicenceType>

export const Regulator = z.enum([
  'Financial Conduct Authority (UK)',
  'Central Bank of Ireland',
  'De Nederlandsche Bank (Netherlands)',
])
export type Regulator = z.infer<typeof Regulator>

export const InvestorType = z.enum([
  'Professional investors',
  'Institutional investors',
  'High-net-worth individuals',
  'Retail investors',
])
export type InvestorType = z.infer<typeof InvestorType>

export const EntityTypeAnswers = z
  .object({
    business: BusinessKind.optional(),
    licenceType: LicenceType.optional().describe('Fintech only.'),
    regulator: Regulator.optional().describe('Fintech only.'),
    licenceNumber: z.string().optional().describe('Fintech only: as shown on the regulator’s register.'),
    holdsClientMoney: z.boolean().optional().describe('Fintech only.'),
    fundAdministrator: z.string().optional().describe('Fund or holding company only.'),
    investorTypes: z.array(InvestorType).optional().describe('Fund or holding company only.'),
  })
  .describe(
    'Section 1, Entity type, as far as it has been answered. Answers that don’t apply to the chosen business are dropped.',
  )
export type EntityTypeAnswers = z.infer<typeof EntityTypeAnswers>

/** Companies House search: fewer letters than this match too much to be useful. */
export const COMPANY_SEARCH_MIN = 3
export const COMPANY_SEARCH_LIMIT = 5

export const Country = z
  .enum([
    'United Kingdom',
    'Australia',
    'China',
    'Denmark',
    'France',
    'Germany',
    'Hong Kong',
    'Ireland',
    'Japan',
    'New Zealand',
    'Norway',
    'Singapore',
    'Sweden',
    'Switzerland',
    'United Arab Emirates',
    'United States',
  ])
  .describe('The countries the demo knows: the United Kingdom first, then the rest alphabetically.')
export type Country = z.infer<typeof Country>

export const CompanyDetailsAnswers = z
  .object({
    country: Country.optional().describe('Country of incorporation. Only the United Kingdom has a register to search.'),
    source: z
      .enum(['Companies House', 'Entered'])
      .optional()
      .describe(
        'Companies House: picked from the register, so the registered details are the register’s. Entered: typed by the client.',
      ),
    legalName: z.string().optional(),
    companyNumber: z.string().optional(),
    incorporatedOn: z.iso.date().optional(),
    sicCode: z.string().optional().describe('E.g. "46900 · Non-specialised wholesale trade".'),
    registeredAddress: z.string().optional(),
    tradingName: z.string().optional().describe('The name customers know the business by.'),
    tradingAddressSame: z
      .boolean()
      .optional()
      .describe('The trading address is the registered one. Taken as yes until answered.'),
    tradingAddress: z.string().optional().describe('Only when it isn’t the registered address.'),
    website: z.string().optional(),
    phoneCode: z.string().optional().describe('The dialling code, e.g. "+44".'),
    phoneNumber: z.string().optional(),
  })
  .describe('Section 2, Company details, as far as it has been answered.')
export type CompanyDetailsAnswers = z.infer<typeof CompanyDetailsAnswers>

export const Currency = z.enum([
  'GBP',
  'EUR',
  'USD',
  'CHF',
  'AUD',
  'CAD',
  'JPY',
  'NZD',
  'SGD',
  'HKD',
  'NOK',
  'SEK',
  'DKK',
  'AED',
  'CNY',
])
export type Currency = z.infer<typeof Currency>

export const Industry = z.enum([
  'Wholesale trade',
  'Retail',
  'Manufacturing',
  'Technology and software',
  'Professional services',
  'Financial services',
  'Logistics and transport',
  'Construction and property',
  'Hospitality and leisure',
  'Health and care',
  'Other',
])
export type Industry = z.infer<typeof Industry>

export const FundsSource = z.enum([
  'Revenue from trading',
  'Investment from shareholders',
  'Loans or credit',
  'Sale of assets',
  'Grants',
])
export type FundsSource = z.infer<typeof FundsSource>

export const MonthlyVolume = z
  .enum(['Under 100k', '100k–500k', '500k–2m', '2m–10m', 'Over 10m'])
  .describe('Expected monthly volume, in GBP.')
export type MonthlyVolume = z.infer<typeof MonthlyVolume>

export const PaymentsPerMonth = z.enum(['Under 50', '50–200', '200–1,000', 'Over 1,000'])
export type PaymentsPerMonth = z.infer<typeof PaymentsPerMonth>

export const PaymentPurpose = z.enum([
  'Paying suppliers',
  'Receiving customer payments',
  'Currency exchange',
  'Payroll',
  'Intercompany',
  'Investments',
])
export type PaymentPurpose = z.infer<typeof PaymentPurpose>

export const DESCRIPTION_MAX = 500

export const BusinessProfileAnswers = z
  .object({
    description: z.string().max(DESCRIPTION_MAX).optional().describe('What the business does, in the client’s words.'),
    industry: Industry.optional(),
    fundsSource: FundsSource.optional().describe('Where the business’s money mainly comes from.'),
    countries: z.array(Country).optional().describe('Countries the business will pay or get paid from.'),
    currencies: z.array(Currency).optional(),
    monthlyVolume: MonthlyVolume.optional(),
    paymentsPerMonth: PaymentsPerMonth.optional(),
    purposes: z.array(PaymentPurpose).optional().describe('What the business will use Ledgerline for.'),
  })
  .describe('Section 3, Business profile, as far as it has been answered.')
export type BusinessProfileAnswers = z.infer<typeof BusinessProfileAnswers>

export const RegisteredCompany = z
  .object({
    companyNumber: z.string(),
    legalName: z.string(),
    status: z.enum(['Active', 'Dissolved']),
    incorporatedOn: z.iso.date(),
    sicCode: z.string(),
    registeredAddress: z.string(),
    town: z.string(),
  })
  .describe('A company on the (mock) Companies House register.')
export type RegisteredCompany = z.infer<typeof RegisteredCompany>
