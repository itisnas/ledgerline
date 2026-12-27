import { Share } from 'lucide-react'
import type { Account } from '@/contract'
import { accountNumberOf, BANK_ADDRESS, BANK_NAME, BIC, sortCodeOf } from '@/domain/banking/account-details'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { SegmentTabsList, SegmentTabsTrigger, Tabs, TabsContent } from '@/web/components/tabs'
import { toast } from '@/web/lib/toast'
import type { DetailsTab } from './details-tab'
import { useAccount, type AccountProps } from './use-account'

type DetailLine = { term: string; value: string; copies: boolean }

/** Each detail of the account, by name, so each tab and the shared text pick theirs. */
function detailLinesOf(account: Account) {
  return {
    beneficiary: { term: 'Beneficiary', value: account.beneficiary, copies: true },
    accountNumber: { term: 'Account number', value: accountNumberOf(account.iban), copies: true },
    sortCode: { term: 'Sort code', value: sortCodeOf(account.iban), copies: true },
    iban: { term: 'IBAN', value: account.iban, copies: true },
    bic: { term: 'SWIFT/BIC', value: BIC, copies: true },
    // As the board draws them: the bank's own name and address aren't copied one by one.
    bank: { term: 'Bank', value: BANK_NAME, copies: false },
    bankAddress: { term: 'Bank address', value: BANK_ADDRESS, copies: false },
  }
}

const localDetails = (account: Account): DetailLine[] => {
  const line = detailLinesOf(account)

  return [line.beneficiary, line.accountNumber, line.sortCode, line.bank, line.bankAddress]
}

const internationalDetails = (account: Account): DetailLine[] => {
  const line = detailLinesOf(account)

  return [line.beneficiary, line.iban, line.bic, line.bank, line.bankAddress]
}

/** Every detail a payer could ask for, one per line: what "Share details" copies. */
function sharedText(account: Account) {
  const line = detailLinesOf(account)
  const lines = [line.beneficiary, line.accountNumber, line.sortCode, line.iban, line.bic, line.bank, line.bankAddress]

  return lines.map(({ term, value }) => `${term}: ${value}`).join('\n')
}

function DetailList({ lines }: { lines: DetailLine[] }) {
  return (
    <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-2.5 text-table">
      {lines.map(({ term, value, copies }) => (
        <div key={term} className="contents">
          <dt className="text-ink-muted">{term}</dt>
          <dd>{copies ? <CopyField label={term} value={value} /> : value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The currencies other than pounds, as a sentence: "EUR, USD, CHF and SEK". */
function othersOf(account: Account) {
  const others = account.balances.map((balance) => balance.currency).filter((currency) => currency !== 'GBP')

  return new Intl.ListFormat('en-GB').format(others)
}

export interface AccountDetailProps extends AccountProps {
  /** The details' tab, as the address holds it. */
  detailsTab: DetailsTab
  onDetailsTab: (detailsTab: DetailsTab) => void
}

export function BankDetails({ entityId, accountId, detailsTab, onDetailsTab }: AccountDetailProps) {
  const { account } = useAccount({ entityId, accountId })

  const share = () =>
    navigator.clipboard.writeText(sharedText(account)).then(
      () => toast.success('Account details copied'),
      () => toast.error('We couldn’t copy the details. Copy them one at a time.'),
    )

  return (
    <section aria-labelledby="details-title" className="card">
      <div className="card-header">
        <h2 id="details-title" className="text-card-title font-semibold">
          Account details
        </h2>
        <Button variant="secondary" size="sm" onClick={share}>
          <Share aria-hidden="true" className="size-3.5" />
          Share details
        </Button>
      </div>
      <Tabs value={detailsTab} onValueChange={onDetailsTab} className="flex flex-col gap-3.5 px-4 pt-3 pb-4">
        <SegmentTabsList aria-label="Account details" className="self-start">
          <SegmentTabsTrigger value="local">Local (UK)</SegmentTabsTrigger>
          <SegmentTabsTrigger value="international">International</SegmentTabsTrigger>
        </SegmentTabsList>
        <TabsContent value="local" className="flex flex-col gap-3.5">
          <DetailList lines={localDetails(account)} />
        </TabsContent>
        <TabsContent value="international" className="flex flex-col gap-3.5">
          <DetailList lines={internationalDetails(account)} />
          <span className="text-caption text-ink-muted">
            Use these details to receive {othersOf(account) || 'other currencies'} by SWIFT or SEPA. For GBP from UK
            banks, use the Local tab.
          </span>
        </TabsContent>
      </Tabs>
    </section>
  )
}
