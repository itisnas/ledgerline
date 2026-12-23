import { TriangleAlert } from 'lucide-react'
import { useId } from 'react'
import { SendInfoRequest, type CaseFile, type InfoRequest, type Me } from '@/contract'
import { flaggedRequests, infoRequestRefusal, type InfoRequestRefusal } from '@/domain/compliance/info-request'
import { clientName } from '@/domain/onboarding/people'
import { ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { IconTip } from '@/web/components/icon-tip'
import { plural } from '@/web/lib/format'
import { useToggle } from '@/web/lib/use-toggle'
import { useRequestInfo } from '../api'

/** Why the button is off, in the tooltip over it. */
const REFUSED: Record<InfoRequestRefusal, string> = {
  'not yours': 'Only the case’s reviewer can request information.',
  decided: 'This case is decided.',
  'sent back': 'Already with the client. The next request can go once they resubmit.',
  'nothing flagged': 'Flag a field to ask the client about it.',
}

const NOTE_LABEL = (
  <>
    Note to the client <span className="font-normal text-ink-muted">· optional</span>
  </>
)

/** The client's banner, then each request under its section, as their overview will show them (canvas `.preview`). */
function ClientPreview({ requests, note }: { requests: InfoRequest[]; note: string }) {
  const labelId = useId()
  const banner = [`Compliance needs ${plural(requests.length, 'thing')} from you.`, note.trim()].filter(Boolean)

  return (
    <div role="group" aria-labelledby={labelId} className="flex flex-col gap-1.5">
      <span id={labelId} className="text-table font-medium">
        What the client will see
      </span>
      <div className="client-preview">
        <p className="warning-banner px-3 py-2">
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-warning" />
          {banner.join(' ')}
        </p>
        {requests.map((request) => (
          <p key={`${request.section}: ${request.message}`} className="flex items-start gap-2.5 text-table">
            <ToneBadge tone="warning" className="shrink-0">
              {request.section}
            </ToneBadge>
            {request.message}
          </p>
        ))}
      </div>
    </div>
  )
}

type RequestFormProps = {
  client: string
  requests: InfoRequest[]
  formId: string
  onSend: (request: SendInfoRequest) => void
}

function RequestForm({ client, requests, formId, onSend }: RequestFormProps) {
  const form = useAppForm({
    defaultValues: { note: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: SendInfoRequest },
    onSubmit: ({ value }) => onSend(SendInfoRequest.parse(value)),
  })
  const items = plural(requests.length, 'flagged item')
  const go = requests.length === 1 ? 'goes' : 'go'

  return (
    <form.AppForm>
      <form.Form id={formId} className="flex flex-col gap-3.5 overflow-auto px-5 py-4.5">
        <p className="text-table text-ink-muted">
          {`${items} ${go} to ${client} as one request. The application moves to More information needed.`}
        </p>
        <form.AppField name="note">
          {(field) => <field.TextareaField label={NOTE_LABEL} className="min-h-14" />}
        </form.AppField>
        <form.Subscribe selector={(state) => state.values.note}>
          {(note) => <ClientPreview requests={requests} note={note} />}
        </form.Subscribe>
      </form.Form>
    </form.AppForm>
  )
}

const LABEL = 'Request more information'

function RequestButtonLabel({ count }: { count: number }) {
  return (
    <>
      {LABEL}
      <span className="ms-1 rounded-full bg-neutral-bg px-1.75 text-caption">{count}</span>
    </>
  )
}

type RequestInfoProps = { file: CaseFile; me: Me }

/** The decision bar's Request more information: every flag as one request, previewed, then sent (canvas CmpWorkspace). */
export function RequestInfo({ file, me }: RequestInfoProps) {
  const [open, dialog] = useToggle()
  const requestInfo = useRequestInfo(file.application.id)
  const formId = useId()
  const requests = flaggedRequests(file.checks)
  const refusal = infoRequestRefusal(file.application, me.name, file.checks)

  if (refusal) {
    return (
      <IconTip label={REFUSED[refusal]}>
        <Button variant="secondary" disabled focusableWhenDisabled>
          <RequestButtonLabel count={requests.length} />
        </Button>
      </IconTip>
    )
  }

  const send = (request: SendInfoRequest) => requestInfo.mutate(request, { onSuccess: dialog.off })

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <DialogTrigger render={<Button variant="secondary" />}>
        <RequestButtonLabel count={requests.length} />
      </DialogTrigger>
      <DialogContent>
        <div className="card-header pe-14">
          <DialogTitle>{LABEL}</DialogTitle>
        </div>
        <RequestForm client={clientName(file.application)} requests={requests} formId={formId} onSend={send} />
        <div className="sheet-footer">
          <DialogClose render={<Button variant="tertiary" />}>Cancel</DialogClose>
          <Button type="submit" form={formId} disabled={requestInfo.isPending}>
            Send request
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
