import { Country, PAYEE_TYPE, type Payee, type PayeeType, type SamplePayee } from '@/contract'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { Tag } from '@/web/components/badges'
import { DataTable, type DataColumn } from '@/web/components/data-table'
import { Flag } from '@/web/components/flag'
import { countryName, formatDate } from '@/web/lib/format'
import { FRAME } from './payees-search'

/** A payee, or a preview's sample of one, which has no type, bank details or payments. */
type PayeeRow = SamplePayee & Partial<Payee>

/*
 * The card's width at which what was paid gives way, so a name seldom needs a second line. Tailwind reads a class only
 * when it is written out whole.
 */
const PAID_HIDDEN = '@max-[880px]:hidden'

const NONE = <span className="text-ink-muted">—</span>

const TYPE_LABEL: Record<PayeeType, string> = {
  [PAYEE_TYPE.business]: 'Business',
  [PAYEE_TYPE.individual]: 'Individual',
}

/** The flags of countries the app pays but doesn't onboard from. */
const OTHER_FLAGS: Partial<Record<string, string>> = { NL: 'flag-nl' }

function flagOf(code: string) {
  const country = Country.safeParse(code)

  return country.success ? COUNTRIES[country.data].flag : OTHER_FLAGS[code]
}

const COLUMNS: DataColumn<PayeeRow>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: ({ name, type }) => (
      <span className="flex items-center gap-2 font-medium whitespace-normal">
        {name}
        <Tag>{type ? TYPE_LABEL[type] : 'Sample'}</Tag>
      </span>
    ),
  },
  {
    id: 'country',
    header: 'Country',
    width: 172,
    cell: ({ country }) => (
      <span className="flex items-center gap-1.5">
        <Flag flag={flagOf(country)} />
        <span className="truncate">{countryName(country)}</span>
      </span>
    ),
  },
  { id: 'currency', header: 'Currency', width: 80, cell: ({ currency }) => currency },
  {
    id: 'account',
    header: 'Bank details',
    width: 150,
    cell: ({ account }) => (account ? <span className="font-mono text-caption text-ink-muted">{account}</span> : NONE),
  },
  {
    id: 'lastPaidAt',
    header: 'Last paid',
    width: 100,
    className: PAID_HIDDEN,
    cell: ({ lastPaidAt }) =>
      lastPaidAt ? <span className="text-ink-muted tabular-nums">{formatDate(lastPaidAt)}</span> : NONE,
  },
  {
    id: 'payments',
    header: 'Payments',
    width: 100,
    className: `text-end ${PAID_HIDDEN}`,
    cell: ({ payments }) => (payments === undefined ? NONE : <span className="tabular-nums">{payments}</span>),
  },
]

interface PayeesTableProps {
  rows: PayeeRow[]
  /** Its rows are on their way. */
  loading?: boolean
  /** What the rows answer: once it changes, the table starts from its top. */
  asked?: string
}

/** Saved payees, by name (canvas Payees). */
export function PayeesTable({ rows, loading, asked }: PayeesTableProps) {
  return (
    <DataTable
      label="Payees"
      rows={rows}
      columns={COLUMNS}
      frame={FRAME}
      loading={loading}
      asked={asked}
      // Without what was paid, the fixed columns and a 220px name; narrower, the table scrolls sideways.
      minWidth={620}
    />
  )
}
