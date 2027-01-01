import { z } from 'zod'

// Every answer chosen from a list is a code. Its words are the app's (src/web/lib/answer-labels.ts), so rewording one
// never changes the API. Each list's codes are named through one object, e.g. `INDUSTRY.retail`.

export const BusinessKind = z
  .enum([
    'private_limited_company',
    'public_limited_company',
    'llp_or_partnership',
    'sole_trader',
    'fintech',
    'fund_or_holding_company',
  ])
  .describe('The radio cards in Entity type. A fintech’s licence type completes its EntityKind.')
export type BusinessKind = z.infer<typeof BusinessKind>
export const BUSINESS_KIND = BusinessKind.enum

export const LicenceType = z.enum(['payment_institution', 'e_money_institution', 'money_service_business'])
export type LicenceType = z.infer<typeof LicenceType>
export const LICENCE_TYPE = LicenceType.enum

export const Regulator = z
  .enum(['fca', 'cbi', 'dnb'])
  .describe('The Financial Conduct Authority (UK), Central Bank of Ireland or De Nederlandsche Bank (Netherlands).')
export type Regulator = z.infer<typeof Regulator>
export const REGULATOR = Regulator.enum

export const InvestorType = z.enum(['professional', 'institutional', 'high_net_worth', 'retail'])
export type InvestorType = z.infer<typeof InvestorType>
export const INVESTOR_TYPE = InvestorType.enum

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
  .enum(['GB', 'AU', 'CN', 'DK', 'FR', 'DE', 'HK', 'IE', 'JP', 'NZ', 'NO', 'SG', 'SE', 'CH', 'AE', 'US'])
  .describe('The countries the demo knows, by ISO 3166-1 code: the United Kingdom first, then the rest by name.')
export type Country = z.infer<typeof Country>
export const COUNTRY = Country.enum

export const DetailsSource = z
  .enum(['companies_house', 'entered'])
  .describe(
    'companies_house: picked from the register, so the registered details are the register’s. entered: typed by the client.',
  )
export type DetailsSource = z.infer<typeof DetailsSource>
export const DETAILS_SOURCE = DetailsSource.enum

export const CompanyDetailsAnswers = z
  .object({
    country: Country.optional().describe('Country of incorporation. Only the United Kingdom has a register to search.'),
    source: DetailsSource.optional(),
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
  'wholesale_trade',
  'retail',
  'manufacturing',
  'technology_and_software',
  'professional_services',
  'financial_services',
  'logistics_and_transport',
  'construction_and_property',
  'hospitality_and_leisure',
  'health_and_care',
  'other',
])
export type Industry = z.infer<typeof Industry>
export const INDUSTRY = Industry.enum

export const FundsSource = z.enum([
  'trading_revenue',
  'shareholder_investment',
  'loans_or_credit',
  'asset_sales',
  'grants',
])
export type FundsSource = z.infer<typeof FundsSource>
export const FUNDS_SOURCE = FundsSource.enum

export const MonthlyVolume = z
  .enum(['under_100k', '100k_to_500k', '500k_to_2m', '2m_to_10m', 'over_10m'])
  .describe('Expected monthly volume, in GBP.')
export type MonthlyVolume = z.infer<typeof MonthlyVolume>
export const MONTHLY_VOLUME = MonthlyVolume.enum

export const PaymentsPerMonth = z.enum(['under_50', '50_to_200', '200_to_1000', 'over_1000'])
export type PaymentsPerMonth = z.infer<typeof PaymentsPerMonth>
export const PAYMENTS_PER_MONTH = PaymentsPerMonth.enum

export const PaymentPurpose = z.enum([
  'supplier_payments',
  'customer_payments',
  'currency_exchange',
  'payroll',
  'intercompany',
  'investments',
])
export type PaymentPurpose = z.infer<typeof PaymentPurpose>
export const PAYMENT_PURPOSE = PaymentPurpose.enum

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

export const RegisterStatus = z.enum(['active', 'dissolved'])
export type RegisterStatus = z.infer<typeof RegisterStatus>
export const REGISTER_STATUS = RegisterStatus.enum

export const RegisteredCompany = z
  .object({
    companyNumber: z.string(),
    legalName: z.string(),
    status: RegisterStatus,
    incorporatedOn: z.iso.date(),
    sicCode: z.string(),
    registeredAddress: z.string(),
    town: z.string(),
  })
  .describe('A company on the (mock) Companies House register.')
export type RegisteredCompany = z.infer<typeof RegisteredCompany>
