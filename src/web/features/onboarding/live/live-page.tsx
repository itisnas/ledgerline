import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Account, Application } from '@/contract'
import { balanceEstimate } from '@/domain/banking/balances'
import { buttonVariants } from '@/web/components/button-variants'
import { CopyField } from '@/web/components/copy-field'
import { formatDateTime } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'

/** The canvas's illustration: a ledger with brass tick. Decorative. */
function Ledger() {
  return (
    <svg width="168" height="112" viewBox="0 0 168 112" fill="none" aria-hidden="true">
      <rect x="22" y="14" width="124" height="84" rx="8" className="stroke-primary-text" strokeWidth="1.5" />
      <path d="M84 14v84" className="stroke-primary-text" strokeWidth="1.5" />
      <path
        d="M34 34h36M34 46h36M34 58h28M34 70h32M98 34h36M98 46h36M98 58h24"
        className="stroke-primary-text"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".45"
      />
      <circle cx="118" cy="74" r="14" className="stroke-brass" strokeWidth="2" />
      <path
        d="M111 74l5 5 9-10"
        className="stroke-brass"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** One thing that's now switched on: a tick, its title and what to do with it (canvas `.li`). */
function Unlocked({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-b border-line py-3 last:border-b-0">
      <Check aria-hidden="true" className="size-4.5 shrink-0 text-success" strokeWidth={1.75} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-table font-medium">{title}</span>
        {children}
      </div>
    </li>
  )
}

function AccountRow({ account }: { account: Account }) {
  return (
    <li className="flex items-center justify-between gap-3 text-table">
      <span>{account.name}</span>
      <CopyField value={account.iban} label={`${account.name} IBAN`} />
      <span className="min-w-19 text-end text-ink-muted tabular-nums">
        {`${formatAmount(balanceEstimate(account.balances, account.currency), account.currency)} ${account.currency}`}
      </span>
    </li>
  )
}

interface LivePageProps {
  application: Application
  accounts: Account[]
}

/** “<entity> is live”: what going live opened and switched on (canvas OnbApproved; spec: becoming Active). */
export function LivePage({ application, accounts }: LivePageProps) {
  if (!application.decidedAt) throw new Error(`${application.id} is live with no decision date`)

  return (
    <div className="flex flex-1 items-center justify-center">
      <section className="card flex w-150 flex-col items-center gap-3 px-10 pt-10 pb-8 text-center">
        <Ledger />
        <h1 className="font-serif text-[36px] leading-11 font-semibold tracking-title">
          {`${application.entityName} is live`}
        </h1>
        <p className="max-w-110 text-body text-ink-muted">
          {`Compliance approved your application on ${formatDateTime(application.decidedAt)}. Your accounts are open and ready to use.`}
        </p>
        <ul className="mt-3 w-full border-t border-line text-start">
          <Unlocked title="Three accounts opened, each with its own GBP IBAN">
            <ul aria-label="Accounts" className="mt-1.5 flex flex-col gap-1.5">
              {accounts.map((account) => (
                <AccountRow key={account.id} account={account} />
              ))}
            </ul>
            <span className="mt-1.5 text-caption text-ink-muted">
              Hold any of 15 currencies in each. New currencies appear when you first receive them.
            </span>
          </Unlocked>
          <Unlocked title="You’re the Administrator">
            <span className="text-caption text-ink-muted">
              Invite your team from User admin and set their approval limits.
            </span>
          </Unlocked>
          <Unlocked title="Approval rules switched on">
            <span className="text-caption text-ink-muted">
              One approval up to 10,000.00 GBP, two above that from different people.
            </span>
          </Unlocked>
          <Unlocked title="Faster Payments, SEPA and SWIFT available">
            <span className="text-caption text-ink-muted">Add a payee to send your first payment.</span>
          </Unlocked>
        </ul>
        <Link
          to="/entities/$entityId"
          params={{ entityId: application.id }}
          className={buttonVariants({ size: 'lg', className: 'mt-3' })}
        >
          Go to dashboard
        </Link>
      </section>
    </div>
  )
}
