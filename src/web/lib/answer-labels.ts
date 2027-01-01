import type {
  BusinessKind,
  EntityKind,
  EntityType,
  FundsSource,
  IdentityDocument,
  Industry,
  InvestorType,
  LicenceType,
  MonthlyVolume,
  PaymentPurpose,
  PaymentsPerMonth,
  PersonRole,
  Regulator,
} from '@/contract'

// The words for each answer the API gives as a code, one list per set: a code without a label fails the typecheck. The
// order they're offered in is the contract's. Countries have theirs in src/domain/onboarding/countries.ts, with their
// flags and dialling codes.

/** The businesses a fintech's licence doesn't split further. */
const NOT_FINTECH = {
  private_limited_company: 'Private limited company',
  public_limited_company: 'Public limited company',
  llp_or_partnership: 'LLP or partnership',
  sole_trader: 'Sole trader',
  fund_or_holding_company: 'Fund or holding company',
}

export const BUSINESS_KIND_LABEL: Record<BusinessKind, string> = { ...NOT_FINTECH, fintech: 'Fintech' }

export const ENTITY_KIND_LABEL: Record<EntityKind, string> = {
  ...NOT_FINTECH,
  fintech_payment_institution: 'Fintech (PSP)',
  fintech_e_money_institution: 'Fintech (EMI)',
  fintech_money_service_business: 'Fintech (MSB)',
}

/** As the dashboard's Type column has room for. */
export const ENTITY_TYPE_LABEL: Record<EntityType, string> = {
  company: 'Company',
  sole_trader: 'Sole trader',
  sub_account: 'Sub-account',
  fintech: 'Fintech',
  fund: 'Fund',
  llp: 'LLP',
}

export const LICENCE_TYPE_LABEL: Record<LicenceType, string> = {
  payment_institution: 'Payment institution (PSP)',
  e_money_institution: 'E-money institution (EMI)',
  money_service_business: 'Money service business (MSB)',
}

export const REGULATOR_LABEL: Record<Regulator, string> = {
  fca: 'Financial Conduct Authority (UK)',
  cbi: 'Central Bank of Ireland',
  dnb: 'De Nederlandsche Bank (Netherlands)',
}

export const INVESTOR_TYPE_LABEL: Record<InvestorType, string> = {
  professional: 'Professional investors',
  institutional: 'Institutional investors',
  high_net_worth: 'High-net-worth individuals',
  retail: 'Retail investors',
}

export const INDUSTRY_LABEL: Record<Industry, string> = {
  wholesale_trade: 'Wholesale trade',
  retail: 'Retail',
  manufacturing: 'Manufacturing',
  technology_and_software: 'Technology and software',
  professional_services: 'Professional services',
  financial_services: 'Financial services',
  logistics_and_transport: 'Logistics and transport',
  construction_and_property: 'Construction and property',
  hospitality_and_leisure: 'Hospitality and leisure',
  health_and_care: 'Health and care',
  other: 'Other',
}

export const FUNDS_SOURCE_LABEL: Record<FundsSource, string> = {
  trading_revenue: 'Revenue from trading',
  shareholder_investment: 'Investment from shareholders',
  loans_or_credit: 'Loans or credit',
  asset_sales: 'Sale of assets',
  grants: 'Grants',
}

/** In GBP, as the questions say; elsewhere `volumeInPounds` adds the sign. */
export const MONTHLY_VOLUME_LABEL: Record<MonthlyVolume, string> = {
  under_100k: 'Under 100k',
  '100k_to_500k': '100k–500k',
  '500k_to_2m': '500k–2m',
  '2m_to_10m': '2m–10m',
  over_10m: 'Over 10m',
}

/** "£100k–500k", "Under £100k" */
export const volumeInPounds = (volume: MonthlyVolume) => MONTHLY_VOLUME_LABEL[volume].replace(/\d/, '£$&')

export const PAYMENTS_PER_MONTH_LABEL: Record<PaymentsPerMonth, string> = {
  under_50: 'Under 50',
  '50_to_200': '50–200',
  '200_to_1000': '200–1,000',
  over_1000: 'Over 1,000',
}

export const PAYMENT_PURPOSE_LABEL: Record<PaymentPurpose, string> = {
  supplier_payments: 'Paying suppliers',
  customer_payments: 'Receiving customer payments',
  currency_exchange: 'Currency exchange',
  payroll: 'Payroll',
  intercompany: 'Intercompany',
  investments: 'Investments',
}

export const PERSON_ROLE_LABEL: Record<PersonRole, string> = {
  director: 'Director',
  proprietor: 'Proprietor',
  partner: 'Partner',
  owner: 'Owner',
  signatory: 'Signatory',
}

export const IDENTITY_DOCUMENT_LABEL: Record<IdentityDocument, string> = {
  passport: 'Passport',
  driving_licence: 'Driving licence',
  national_id_card: 'National ID card',
}
