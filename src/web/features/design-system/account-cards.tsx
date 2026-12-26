import type { Account, SampleAccount } from '@/contract'
import { Panel } from '@/web/components/panel'
import { AccountCardContent, AccountCardSkeleton, SampleAccountCard } from '@/web/features/entity'
import { Section } from './shared'

/**
 * Four of the demo's accounts, one per colour. Written out, not fetched: the page opens signed out. A test holds them to
 * the seed, so each name opens its account.
 */
// One account per line, so the list reads as a table.
// prettier-ignore
const ACCOUNTS: Account[] = [
  { id: 'acc_ck8ltsbr', entityId: 'ent_f4jmqet8', name: 'Vendors', iban: 'GB26 LDGR 4012 3456 7890 12', beneficiary: 'ACME CORP LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 973_698_16 }, { currency: 'EUR', amount: 184_250_00 }, { currency: 'USD', amount: 96_400_00 }, { currency: 'CHF', amount: 18_650_00 }, { currency: 'SEK', amount: 330_920_12 }] },
  { id: 'acc_ntywscr9', entityId: 'ent_f4jmqet8', name: 'Contractors', iban: 'GB30 LDGR 4012 3456 7891 34', beneficiary: 'ACME CORP LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 612_682_75 }, { currency: 'EUR', amount: 120_400_00 }, { currency: 'USD', amount: 64_250_00 }, { currency: 'AUD', amount: 58_000_00 }, { currency: 'CAD', amount: 41_250_00 }, { currency: 'JPY', amount: 48_000_00 }] },
  { id: 'acc_p1ctbes1', entityId: 'ent_f4jmqet8', name: 'Clients', iban: 'GB34 LDGR 4012 3456 7892 56', beneficiary: 'ACME CORP LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 1_233_548_26 }, { currency: 'EUR', amount: 312_500_00 }, { currency: 'USD', amount: 240_750_00 }, { currency: 'SGD', amount: 86_400_00 }, { currency: 'HKD', amount: 650_000_00 }, { currency: 'AED', amount: 420_000_00 }, { currency: 'CNY', amount: 1_150_000_00 }] },
  { id: 'acc_8gvot3i0', entityId: 'ent_3r9od99d', name: 'Safeguarding', iban: 'GB90 LDGR 4012 3456 7952 32', beneficiary: 'EPSILON SYSTEMS LTD', currency: 'GBP', balances: [{ currency: 'GBP', amount: 100_000_00 }] },
]

/** A preview's account, as on canvas board 0. */
const SAMPLE: SampleAccount = {
  id: 'sample',
  name: 'Main account',
  balances: [{ currency: 'GBP', amount: 48_200_00 }],
}

export function AccountCardSection() {
  return (
    <Section
      n="08"
      title="Account cards"
      note="Small colour square before the account name, one of four in turn, on a plain surface. 1px lift on hover. A preview has no bank details, real or fake. Loading keeps every box."
    >
      <div className="@container">
        <div className="account-grid">
          {ACCOUNTS.map((account, index) => (
            <Panel
              key={account.id}
              className="transition-transform duration-150 hover:-translate-y-px"
              skeleton={<AccountCardSkeleton />}
            >
              <AccountCardContent account={account} index={index} display="GBP" />
            </Panel>
          ))}
          <div className="card">
            <SampleAccountCard account={SAMPLE} index={1} display="GBP" />
          </div>
          <Panel label="Account card, loading" skeleton={<AccountCardSkeleton />} loading>
            {null}
          </Panel>
        </div>
      </div>
    </Section>
  )
}
