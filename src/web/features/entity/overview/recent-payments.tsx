import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Entity, Payment } from '@/contract'
import { MAKE_PAYMENTS } from '@/domain/banking/access'
import { Can } from '@/web/components/access'
import { StatusBadge, Tag } from '@/web/components/badges'
import { ButtonLink } from '@/web/components/button-link'
import { Money } from '@/web/components/money'
import { PanelEmpty } from '@/web/components/panel-empty'
import { formatDateTime } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'
import { STATUS_LABEL } from '@/web/lib/status'
import { recentPaymentsQuery } from '../api'

/** What a row shows of a payment, or of a preview's sample of one. */
type RecentPayment = Pick<Payment, 'payee' | 'status' | 'amount' | 'currency'> & { updatedAt?: string }

interface PaymentRowProps {
  payment: RecentPayment
  /** Its payee, as what opens it; a sample opens nothing. */
  children?: ReactNode
}

/** A payment, or a preview's sample of one: tagged so, and never updated. */
export function PaymentRow({ payment, children = payment.payee }: PaymentRowProps) {
  const { updatedAt } = payment

  return (
    <li className={cn('recent-row relative', !updatedAt && 'text-ink-muted')}>
      <span className="recent-icon">
        <ArrowUpRight aria-hidden="true" className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-table font-medium">{children}</span>
          {!updatedAt && <Tag>Sample</Tag>}
        </span>
        <span className="text-caption text-ink-muted">Last updated {updatedAt ? formatDateTime(updatedAt) : '—'}</span>
      </div>
      <StatusBadge status={STATUS_LABEL[payment.status]} />
      <Money amount={payment.amount} currency={payment.currency} className="w-32 justify-end text-table" />
    </li>
  )
}

/** A payment slip, its arrow in brass (canvas EntityDash, Theta). */
function PaymentIllustration() {
  return (
    <svg width="112" height="76" viewBox="0 0 112 76" fill="none" aria-hidden="true">
      <rect x="10" y="8" width="92" height="60" rx="6" stroke="var(--primary-text)" strokeWidth="1.5" />
      <path
        d="M22 24h40M22 34h30M22 44h36"
        stroke="var(--primary-text)"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".45"
      />
      <path
        d="M74 46l10-10m0 0h-7m7 0v7"
        stroke="var(--brass)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function RecentPaymentsList({ entity }: { entity: Entity }) {
  const {
    data: { items: payments },
  } = useSuspenseQuery(recentPaymentsQuery(entity.id))

  if (!payments.length) {
    return (
      <PanelEmpty
        title="No payments yet"
        illustration={<PaymentIllustration />}
        className="min-h-75"
        action={
          <Can do={MAKE_PAYMENTS}>
            <ButtonLink
              to="/entities/$entityId/payments/new"
              params={{ entityId: entity.id }}
              variant="primary"
              size="sm"
            >
              New payment
            </ButtonLink>
          </Can>
        }
      >
        Payments you send from {entity.name} will appear here.
      </PanelEmpty>
    )
  }

  return (
    <ul aria-label="Recent payments">
      {payments.map((payment) => (
        <PaymentRow key={payment.id} payment={payment}>
          <Link
            to="/entities/$entityId/payments"
            params={{ entityId: entity.id }}
            search={{ payment: payment.id }}
            className="row-button"
          >
            {payment.payee}
          </Link>
        </PaymentRow>
      ))}
    </ul>
  )
}
