import { CheckCircle2 } from 'lucide-react'
import { useId } from 'react'
import { IdentityDocument, type Identity } from '@/contract'
import { formatDateTime } from '@/web/lib/format'

/** What the summary says was sent for each document. */
const SENT: Record<IdentityDocument, string> = {
  Passport: 'Passport · photo page',
  'Driving licence': 'Driving licence · front and back',
  'National ID card': 'National ID card · front and back',
}

interface SubmittedCardProps {
  identity: Identity
  firstName: string
}

/** "Identity submitted" (canvas OnbS5Done), and the same card once the check has passed. */
export function SubmittedCard({ identity, firstName }: SubmittedCardProps) {
  const headingId = useId()
  const { document, selfieAt } = identity
  if (!document || !selfieAt) throw new Error('A submitted identity check has its document and selfie')

  const verified = identity.check === 'Verified'
  const checking = `Thanks, ${firstName}. We’re checking your ${document.toLowerCase()} and selfie. This usually takes a few minutes, and the section shows Complete when it’s done.`
  const passed = `Thanks, ${firstName}. Your ${document.toLowerCase()} and selfie are verified.`

  return (
    <section aria-labelledby={headingId} className="card flex flex-col items-start gap-3.5 p-5 shadow-none">
      <span aria-hidden="true" className="grid size-10 place-items-center rounded-full bg-success-bg text-success">
        <CheckCircle2 className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <h2 id={headingId} className="text-section font-semibold">
          {verified ? 'Identity verified' : 'Identity submitted'}
        </h2>
        <p className="text-table text-ink-muted">{verified ? passed : checking}</p>
      </div>
      <dl className="flex w-full flex-col gap-1.5 border-t border-line pt-3 text-table">
        <div className="flex justify-between">
          <dt className="text-ink-muted">Document</dt>
          <dd>{SENT[document]}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-ink-muted">Selfie</dt>
          <dd>Captured {formatDateTime(selfieAt)}</dd>
        </div>
      </dl>
    </section>
  )
}
