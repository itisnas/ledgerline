import { useQuery } from '@tanstack/react-query'
import {
  PAYMENT_KIND,
  PAYMENT_STATUS,
  type AccountListing,
  type Me,
  type PaymentsAsked,
  type SinglePayment,
  type SinglePaymentDetails,
} from '@/contract'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { meQuery } from '@/web/api/session'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag } from '@/web/components/money'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { Skeleton } from '@/web/components/skeleton'
import { formatAmount } from '@/web/lib/money'
import { STATUS_LABEL } from '@/web/lib/status'
import { paymentQuery, paymentsQuery } from '../api'
import { PaymentApprovals } from './payment-approvals'
import { PaymentConversion, PaymentFacts, PaymentFailure } from './payment-facts'
import { PaymentFooter } from './payment-footer'
import { PaymentTimeline } from './payment-timeline'

/** The amount, large, then where it is and who it goes to. */
function Summary({ payment }: { payment: SinglePayment }) {
  const { amount, currency, status, payee } = payment

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2.5 text-page font-semibold tabular-nums">
        <CurrencyFlag currency={currency} className="size-6" />
        <span>{formatAmount(amount, currency)}</span>
        <span className="text-body font-medium text-ink-muted">{currency}</span>
      </p>
      <p className="flex items-center gap-2">
        <StatusBadge status={STATUS_LABEL[status]} />
        <span className="text-ink-muted">
          to <span className="font-medium text-ink">{payee}</span>
        </span>
      </p>
    </div>
  )
}

const ROWS = { timeline: 5, details: 9 }

/** The rest's place while it loads, in the same order: the callout or approvals its status brings, then the lists. */
function RestSkeleton({ status }: { status: SinglePayment['status'] }) {
  return (
    <>
      {status === PAYMENT_STATUS.failed && <Skeleton className="h-22 shrink-0 rounded-lg" />}
      {status === PAYMENT_STATUS.awaiting_approval && <Skeleton className="h-30 shrink-0 rounded-lg" />}
      <div>
        <Skeleton className="mb-3 h-4 w-20" />
        {Array.from({ length: ROWS.timeline }, (_, index) => (
          <div key={index} className="progress-step">
            <Skeleton className="progress-marker rounded-full" />
            <span className="flex h-10 flex-1 flex-col justify-around">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-4 w-16" />
        {Array.from({ length: ROWS.details }, (_, index) => (
          <div key={index} className="grid h-5 grid-cols-[132px_1fr] items-center gap-x-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>
    </>
  )
}

interface RestProps {
  payment: SinglePaymentDetails
  account: AccountListing
  userId: string
  approvalLimit: number | undefined
}

/** What only the payment's own answer has. */
function Rest({ payment, account, userId, approvalLimit }: RestProps) {
  const { status, conversion } = payment

  return (
    <>
      <PaymentFailure payment={payment} account={account} />
      {status === PAYMENT_STATUS.awaiting_approval && (
        <PaymentApprovals payment={payment} userId={userId} approvalLimit={approvalLimit} />
      )}
      <PaymentTimeline payment={payment} userId={userId} />
      <PaymentFacts payment={payment} account={account} userId={userId} />
      {conversion && <PaymentConversion payment={payment} conversion={conversion} />}
    </>
  )
}

interface OpenPaymentProps {
  /** As its row has it, until its own answer is here. */
  payment: SinglePayment
  details: SinglePaymentDetails | undefined
  account: AccountListing | undefined
  me: Me | undefined
  approvalLimit: number | undefined
  failed: boolean
  onRetry: () => void
}

/** What the row says is here at once; the rest loads into it, or says that it couldn't. */
function OpenPayment({ payment, details, account, me, approvalLimit, failed, onRetry }: OpenPaymentProps) {
  const ready = details && account && me

  return (
    <>
      <div className="flex min-h-15 items-center border-b border-line ps-5 pe-14">
        <SheetTitle className="sr-only">{`Payment ${payment.id}`}</SheetTitle>
        <CopyField value={payment.id} label="payment ID" />
      </div>
      <div aria-busy={!ready && !failed} className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
        <Summary payment={payment} />
        {ready && <Rest payment={details} account={account} userId={me.id} approvalLimit={approvalLimit} />}
        {!ready && !failed && <RestSkeleton status={payment.status} />}
        {failed && (
          <div role="alert" className="flex items-center gap-3">
            <span className="text-ink-muted">We couldn’t load the rest of this payment.</span>
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
      </div>
      {me && !failed && <PaymentFooter payment={payment} details={ready && details} userId={me.id} />}
    </>
  )
}

interface PaymentSheetProps {
  entityId: string
  /** The payment the address names, by its id. */
  paymentId: string | undefined
  /** What the table behind the sheet asks for: the page it has opens the sheet at once. */
  asked: PaymentsAsked
  onClose: () => void
}

/** One payment to one payee, whole (canvas Payments). */
export function PaymentSheet({ entityId, paymentId = '', asked, onClose }: PaymentSheetProps) {
  // A link's payment may be on any page. One that isn't the entity's opens nothing.
  const own = useQuery({ ...paymentQuery(entityId, paymentId), enabled: Boolean(paymentId) })
  const accounts = useQuery(entityAccountsQuery(entityId))
  const me = useQuery(meQuery())
  const { data: entities } = useQuery(entitiesQuery())
  // Read, never asked for: that is the table's to do.
  const { data: page } = useQuery({ ...paymentsQuery(entityId, asked), enabled: false })

  const listed = page?.items.find(({ id }) => id === paymentId)
  const details = own.data?.kind === PAYMENT_KIND.single ? own.data : undefined
  const payment = details ?? listed
  // Retry goes back to waiting, and a refetch that fails leaves what is already here.
  const missing = [own, accounts, me].filter(({ data, isError, isFetching }) => isError && !data && !isFetching)

  return (
    <Sheet open={payment?.kind === PAYMENT_KIND.single} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-110">
        {payment?.kind === PAYMENT_KIND.single && (
          <OpenPayment
            payment={payment}
            details={details}
            account={accounts.data?.find(({ id }) => id === payment.accountId)}
            me={me.data}
            approvalLimit={entities?.find(({ id }) => id === entityId)?.approvalLimit}
            failed={missing.length > 0}
            onRetry={() => missing.forEach(({ refetch }) => void refetch())}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
