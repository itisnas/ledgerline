import { useQuery } from '@tanstack/react-query'
import {
  PAYMENT_KIND,
  PAYMENT_STATUS,
  type AccountListing,
  type Me,
  type Payment,
  type PaymentDetails,
  type PaymentsAsked,
} from '@/contract'
import { stepsToCome } from '@/domain/banking/payment-progress'
import { entitiesQuery, entityAccountsQuery } from '@/web/api/entities'
import { meQuery } from '@/web/api/session'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag } from '@/web/components/money'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { Skeleton } from '@/web/components/skeleton'
import { upperFirst } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { STATUS_LABEL } from '@/web/lib/status'
import { cn, times } from '@/web/lib/utils'
import { paymentQuery, paymentsQuery } from '../api'
import { BatchFacts, BatchPayments, BatchPaymentsSkeleton } from './batch-facts'
import { PaymentApprovals } from './payment-approvals'
import { PaymentConversion, PaymentFacts, PaymentFailure } from './payment-facts'
import { PaymentFooter } from './payment-footer'
import { NOUN, otherAmounts } from './payment-rows'
import { PaymentTimeline } from './payment-timeline'

/** The amount, large, then where it is and who it goes to; a batch has its other currencies and its name. */
function Summary({ payment }: { payment: Payment }) {
  const { amount, currency, status, payee } = payment
  const isBatch = payment.kind === PAYMENT_KIND.bulk
  const others = isBatch && otherAmounts(payment)

  return (
    <div className="flex flex-col gap-2">
      <p className="flex items-center gap-2.5 text-page font-semibold tabular-nums">
        {!isBatch && <CurrencyFlag currency={currency} className="size-6" />}
        <span>{formatAmount(amount, currency)}</span>
        <span className="text-body font-medium text-ink-muted">{currency}</span>
      </p>
      {others && <p className="text-ink-muted tabular-nums">{others}</p>}
      <p className="flex items-center gap-2">
        <StatusBadge status={STATUS_LABEL[status]} />
        <span className="text-ink-muted">
          {isBatch ? 'Bulk batch ·' : 'to'} <span className="font-medium text-ink">{payee}</span>
        </span>
      </p>
    </div>
  )
}

const TIMELINE_ROWS = 5
const DETAIL_ROWS = { [PAYMENT_KIND.single]: 9, [PAYMENT_KIND.bulk]: 4 }

/** The rest's place while it loads, in the same order: the callout or approvals its status brings, then the lists. */
function RestSkeleton({ payment }: { payment: Payment }) {
  const { status } = payment
  // A step to come is one line; the others also say who or what.
  const stepsReached = TIMELINE_ROWS - stepsToCome(status).length

  return (
    <>
      {status === PAYMENT_STATUS.failed && <Skeleton className="h-22 shrink-0 rounded-lg" />}
      {status === PAYMENT_STATUS.awaiting_approval && <Skeleton className="h-30 shrink-0 rounded-lg" />}
      <div>
        <Skeleton className="mb-3 h-4 w-20" />
        {times(TIMELINE_ROWS).map((index) => (
          <div key={index} className="progress-step">
            <Skeleton className="progress-marker rounded-full" />
            <span className={cn('flex flex-1 flex-col justify-around', index < stepsReached ? 'h-10' : 'h-5.5')}>
              <Skeleton className="h-3.5 w-2/5" />
              {index < stepsReached && <Skeleton className="h-3 w-3/5" />}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-4 w-16" />
        {times(DETAIL_ROWS[payment.kind]).map((index) => (
          <div key={index} className="grid h-5 grid-cols-[132px_1fr] items-center gap-x-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-3 w-40" />
          </div>
        ))}
      </div>
      {payment.kind === PAYMENT_KIND.bulk && <BatchPaymentsSkeleton count={payment.payments.length} />}
    </>
  )
}

interface FactsProps {
  payment: PaymentDetails
  account: AccountListing
  userId: string
}

/** Where a payment goes and what it cost, or what a batch's payments share. */
function Facts({ payment, account, userId }: FactsProps) {
  if (payment.kind === PAYMENT_KIND.bulk) return <BatchFacts batch={payment} account={account} userId={userId} />

  const { conversion } = payment

  return (
    <>
      <PaymentFacts payment={payment} account={account} userId={userId} />
      {conversion && <PaymentConversion payment={payment} conversion={conversion} />}
    </>
  )
}

interface RestProps extends FactsProps {
  approvalLimit: number | undefined
}

/** What only the payment's own answer has. */
function Rest({ payment, account, userId, approvalLimit }: RestProps) {
  return (
    <>
      {payment.kind === PAYMENT_KIND.single && <PaymentFailure payment={payment} account={account} />}
      {payment.status === PAYMENT_STATUS.awaiting_approval && (
        <PaymentApprovals payment={payment} userId={userId} approvalLimit={approvalLimit} />
      )}
      <PaymentTimeline payment={payment} userId={userId} />
      <Facts payment={payment} account={account} userId={userId} />
    </>
  )
}

interface OpenPaymentProps {
  /** As its row has it, until its own answer is here. */
  payment: Payment
  details: PaymentDetails | undefined
  account: AccountListing | undefined
  me: Me | undefined
  approvalLimit: number | undefined
  failed: boolean
  onRetry: () => void
}

/** What the row says is here at once; the rest loads into it, or says that it couldn't. */
function OpenPayment({ payment, details, account, me, approvalLimit, failed, onRetry }: OpenPaymentProps) {
  const ready = details && account && me
  const noun = NOUN[payment.kind]

  return (
    <>
      <div className="flex min-h-15 items-center border-b border-line ps-5 pe-14">
        <SheetTitle className="sr-only">{`${upperFirst(noun)} ${payment.id}`}</SheetTitle>
        <CopyField value={payment.id} label={`${noun} ID`} />
      </div>
      <div
        aria-busy={!ready && !failed}
        role="region"
        aria-label={`${upperFirst(noun)} details`}
        // A batch has nothing else in here to focus, and the keyboard needs something to scroll it from.
        tabIndex={0}
        className="scroll-region flex flex-1 flex-col gap-5 overflow-y-auto p-5"
      >
        <Summary payment={payment} />
        {ready && <Rest payment={details} account={account} userId={me.id} approvalLimit={approvalLimit} />}
        {!ready && !failed && <RestSkeleton payment={payment} />}
        {failed && (
          <div role="alert" className="flex items-center gap-3">
            <span className="text-ink-muted">{`We couldn’t load the rest of this ${noun}.`}</span>
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          </div>
        )}
        {/* Known from its row, but shown with what goes above it, so nothing moves it. */}
        {payment.kind === PAYMENT_KIND.bulk && (ready || failed) && <BatchPayments batch={payment} />}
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

/** One payment to one payee, or one bulk batch, whole (canvas Payments, PaymentsSheetBatch). */
export function PaymentSheet({ entityId, paymentId = '', asked, onClose }: PaymentSheetProps) {
  // A link's payment may be on any page. One that isn't the entity's opens nothing.
  const own = useQuery({ ...paymentQuery(entityId, paymentId), enabled: Boolean(paymentId) })
  const accounts = useQuery(entityAccountsQuery(entityId))
  const me = useQuery(meQuery())
  const { data: entities } = useQuery(entitiesQuery())
  // Read, never asked for: that is the table's to do.
  const { data: page } = useQuery({ ...paymentsQuery(entityId, asked), enabled: false })

  const listed = page?.items.find(({ id }) => id === paymentId)
  const payment = own.data ?? listed
  // Retry goes back to waiting, and a refetch that fails leaves what is already here.
  const missing = [own, accounts, me].filter(({ data, isError, isFetching }) => isError && !data && !isFetching)

  return (
    <Sheet open={Boolean(payment)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-110">
        {payment && (
          <OpenPayment
            payment={payment}
            details={own.data}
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
