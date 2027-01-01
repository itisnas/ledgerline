import { registeredDetails } from '@/domain/onboarding/company-details'
import { REGISTER_STATUS, type CompanyDetailsAnswers, type RegisteredCompany } from '@/contract'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { DECIDED_ELSEWHERE, type DecidedElsewhere } from './other-clients'

/** A decided application's company: registered at an office in its town. */
function decidedCompany({ companyNumber, entityName, town }: DecidedElsewhere): RegisteredCompany {
  return {
    companyNumber,
    legalName: `${entityName.toUpperCase()} LTD`,
    status: REGISTER_STATUS.active,
    incorporatedOn: '2019-04-01',
    sicCode: '82990 · Other business support service activities',
    registeredAddress: `1 High Street, ${town}, United Kingdom`,
    town,
  }
}

/** The mock Companies House register: every seeded entity, and the canvas's look-alikes for “Mu Trading”. */
export const COMPANIES_HOUSE: RegisteredCompany[] = [
  {
    companyNumber: '14829377',
    legalName: 'MU TRADING LTD',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2021-03-03',
    sicCode: '46900 · Non-specialised wholesale trade',
    registeredAddress: '4 Canal Wharf, Leeds, LS11 5PY, United Kingdom',
    town: 'Leeds',
  },
  {
    companyNumber: '12034581',
    legalName: 'MU TRADING GROUP LIMITED',
    status: REGISTER_STATUS.dissolved,
    incorporatedOn: '2019-06-11',
    sicCode: '70100 · Activities of head offices',
    registeredAddress: '18 Spring Gardens, Manchester, M2 1FB, United Kingdom',
    town: 'Manchester',
  },
  {
    companyNumber: '09917342',
    legalName: 'MUTRADE SOLUTIONS LTD',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2015-09-22',
    sicCode: '62020 · Information technology consultancy activities',
    registeredAddress: '7 Temple Quay, Bristol, BS1 6DZ, United Kingdom',
    town: 'Bristol',
  },
  {
    companyNumber: '13377120',
    legalName: 'LAMBDA PAY LTD',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2021-05-17',
    sicCode: '66190 · Other activities auxiliary to financial services',
    registeredAddress: '22 Finsbury Square, London, EC2A 1DX, United Kingdom',
    town: 'London',
  },
  {
    companyNumber: '11208456',
    legalName: 'KAPPA LOGISTICS LIMITED',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2018-02-08',
    sicCode: '52290 · Other transportation support activities',
    registeredAddress: 'Unit 3, Trafford Park, Manchester, M17 1SN, United Kingdom',
    town: 'Manchester',
  },
  {
    companyNumber: '10564233',
    legalName: 'THETA GROUP LIMITED',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2017-01-12',
    sicCode: '70100 · Activities of head offices',
    registeredAddress: '1 St Peter’s Square, Manchester, M2 3DE, United Kingdom',
    town: 'Manchester',
  },
  {
    companyNumber: '12890417',
    legalName: 'NU VENTURES LTD',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2020-09-14',
    sicCode: '64303 · Activities of venture and development capital companies',
    registeredAddress: '40 Berkeley Square, London, W1J 5AL, United Kingdom',
    town: 'London',
  },
  {
    companyNumber: '08814552',
    legalName: 'BETA INDUSTRIES LIMITED',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2013-12-04',
    sicCode: '25620 · Machining',
    registeredAddress: '9 Colmore Row, Birmingham, B3 2BJ, United Kingdom',
    town: 'Birmingham',
  },
  {
    companyNumber: '07340981',
    legalName: 'ACME CORP LIMITED',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2010-08-02',
    sicCode: '46190 · Agents involved in the sale of a variety of goods',
    registeredAddress: '100 Bishopsgate, London, EC2N 4AG, United Kingdom',
    town: 'London',
  },
  {
    companyNumber: '12480733',
    legalName: 'RHO ANALYTICS LTD',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2020-02-19',
    sicCode: '62012 · Business and domestic software development',
    registeredAddress: '15 Hatton Garden, London, EC1N 8AT, United Kingdom',
    town: 'London',
  },
  {
    companyNumber: '13894021',
    legalName: 'SIGMA REMIT LIMITED',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2022-01-24',
    sicCode: '64999 · Financial intermediation not elsewhere classified',
    registeredAddress: '30 Crown Place, London, EC2A 4ES, United Kingdom',
    town: 'London',
  },
  {
    companyNumber: '12650318',
    legalName: 'OMICRON FREIGHT LTD',
    status: REGISTER_STATUS.active,
    incorporatedOn: '2020-06-08',
    sicCode: '52290 · Other transportation support activities',
    registeredAddress: 'Port House, Felixstowe, IP11 3SY, United Kingdom',
    town: 'Felixstowe',
  },
  ...DECIDED_ELSEWHERE.map(decidedCompany),
]

export function registeredCompany(companyNumber: string | undefined) {
  return COMPANIES_HOUSE.find((company) => company.companyNumber === companyNumber)
}

type HowTheyTrade = { tradingName: string; website: string; phoneNumber: string }

/** A seeded entity's finished Company details: picked from the register, trading from the registered address. */
export function seededCompanyDetails(companyNumber: string, trading: HowTheyTrade): CompanyDetailsAnswers {
  const company = registeredCompany(companyNumber)
  if (!company) throw new Error(`No company ${companyNumber} on the mock register`)

  return {
    ...registeredDetails(company),
    ...trading,
    tradingAddressSame: true,
    phoneCode: COUNTRIES.GB.diallingCode,
  }
}
