import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useState } from 'react'
import { companySearchQuery } from '../api'
import { REGISTER_STATUS, COMPANY_SEARCH_MIN, type RegisteredCompany } from '@/contract'
import { ToneBadge } from '@/web/components/badges'
import {
  Combobox,
  ComboboxAddon,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@/web/components/combobox'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { formatFullDate } from '@/web/lib/format'
import { REGISTER_STATUS_LABEL } from '@/web/lib/status'
import { fieldId } from '../sections/field-id'

const id = fieldId('source')
const HELP = `Type at least ${COMPANY_SEARCH_MIN} letters of its name, or its number.`

/** For screen readers, once the results are in. */
function foundText(count: number) {
  return count === 1 ? '1 company found' : `${count} companies found`
}

/** What the list says when it has no companies to show. */
function emptyText(typed: string, searching: boolean, failed: boolean) {
  if (typed.trim().length < COMPANY_SEARCH_MIN) return `Type at least ${COMPANY_SEARCH_MIN} letters to search.`
  if (failed) return 'We couldn’t search Companies House. Try again, or enter your details yourself.'
  if (searching) return 'Searching Companies House…'

  return `No companies match “${typed.trim()}”.`
}

function CompanyOption({ company }: { company: RegisteredCompany }) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-table font-semibold">{company.legalName}</span>
        <span className="text-caption text-ink-muted">
          <span className="font-mono">{company.companyNumber}</span> · Incorporated{' '}
          {formatFullDate(company.incorporatedOn)} · {company.town}
        </span>
      </span>
      <ToneBadge tone={company.status === REGISTER_STATUS.active ? 'success' : 'neutral'}>
        {REGISTER_STATUS_LABEL[company.status]}
      </ToneBadge>
    </>
  )
}

interface CompanySearchProps {
  error: string | undefined
  onPick: (company: RegisteredCompany) => void
  onEnterYourself: () => void
}

/** "Find your company": Companies House matches from 3 letters, and a way out for a company it can't find. */
export function CompanySearch({ error, onPick, onEnterYourself }: CompanySearchProps) {
  const [typed, setTyped] = useState('')
  const search = useQuery(companySearchQuery(typed))
  const tooShort = typed.trim().length < COMPANY_SEARCH_MIN
  const results = tooShort ? [] : (search.data ?? [])

  return (
    <Field>
      <FieldLabel htmlFor={id}>Find your company</FieldLabel>
      <Combobox
        items={results}
        filter={null}
        inputValue={typed}
        onInputValueChange={setTyped}
        itemToStringLabel={(company: RegisteredCompany) => company.legalName}
        isItemEqualToValue={(a: RegisteredCompany, b: RegisteredCompany) => a.companyNumber === b.companyNumber}
        onValueChange={(company: RegisteredCompany | null) => company && onPick(company)}
      >
        <ComboboxInput
          id={id}
          showTrigger={false}
          placeholder="Company name or number"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, HELP, error)}
        >
          <ComboboxAddon align="inline-start">
            <Search aria-hidden="true" className="size-4 text-ink-muted" />
          </ComboboxAddon>
          <ComboboxAddon align="inline-end">
            <span className="text-caption text-ink-muted">Companies House</span>
          </ComboboxAddon>
        </ComboboxInput>
        <ComboboxContent className="w-130 max-w-130">
          <ComboboxEmpty>{emptyText(typed, search.isFetching, search.isError)}</ComboboxEmpty>
          <ComboboxList>
            {(company: RegisteredCompany) => (
              <ComboboxItem
                key={company.companyNumber}
                value={company}
                disabled={company.status === REGISTER_STATUS.dissolved}
              >
                <CompanyOption company={company} />
              </ComboboxItem>
            )}
          </ComboboxList>
          <p className="px-2.5 pt-2 pb-1 text-caption text-ink-muted">
            Can’t see it?{' '}
            <button type="button" className="link" onClick={onEnterYourself}>
              Enter your details yourself
            </button>
          </p>
        </ComboboxContent>
      </Combobox>
      <FieldDescription id={`${id}-help`}>{HELP}</FieldDescription>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      <span role="status" className="sr-only">
        {tooShort || search.isFetching ? '' : foundText(results.length)}
      </span>
    </Field>
  )
}
