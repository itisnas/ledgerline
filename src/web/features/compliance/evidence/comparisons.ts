import type { CaseFile, RegisteredCompany } from '@/contract'
import { formatFullDate } from '@/web/lib/format'
import { REGISTER_STATUS_LABEL } from '@/web/lib/status'

/**
 * One answer on both sides, each as the reviewer reads it. `field` is the Company details field it checks; status and
 * SIC code are the register's alone.
 */
type Comparison = { label: string; application: string; register: string; mono?: boolean; field?: string }

const fullDate = (iso: string | undefined) => (iso ? formatFullDate(iso) : '')

/** The client's answers against the register, in the canvas's order; status and SIC code are the register's alone. */
export function comparisons(file: CaseFile, register: RegisteredCompany): Comparison[] {
  const details = file.application.companyDetails
  const status = REGISTER_STATUS_LABEL[register.status]

  return [
    { label: 'Name', application: details.legalName ?? '', register: register.legalName, field: 'legalName' },
    {
      label: 'Number',
      application: details.companyNumber ?? '',
      register: register.companyNumber,
      mono: true,
      field: 'companyNumber',
    },
    { label: 'Status', application: status, register: status },
    {
      label: 'Incorporated',
      application: fullDate(details.incorporatedOn),
      register: fullDate(register.incorporatedOn),
      field: 'incorporatedOn',
    },
    { label: 'SIC code', application: register.sicCode, register: register.sicCode },
    {
      label: 'Registered address',
      application: details.registeredAddress ?? '',
      register: register.registeredAddress,
      field: 'registeredAddress',
    },
  ]
}

export const differencesOf = (file: CaseFile, register: RegisteredCompany) =>
  comparisons(file, register).filter((row) => row.application !== row.register)
