import { useId } from 'react'
import { RejectQueuedRequest, type QueuedRequest } from '@/contract'
import { Button } from '@/web/components/button'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useDeciding, useRejectRequest } from '../api'

interface RejectCardProps {
  request: QueuedRequest
  onCancel: () => void
}

/** The card under the table that asks why, in words for the client (canvas CmpRequests). */
export function RejectCard({ request, onCancel }: RejectCardProps) {
  const headingId = useId()
  const reject = useRejectRequest(request)
  const deciding = useDeciding(request.id)
  const form = useAppForm({
    defaultValues: { reason: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: RejectQueuedRequest },
    onSubmit: ({ value }) => reject.mutate(RejectQueuedRequest.parse(value)),
  })

  return (
    <section aria-labelledby={headingId} className="card flex max-w-140 flex-col gap-3 p-4">
      <h2 id={headingId} className="text-card-title font-semibold">{`Reject “${request.name}”`}</h2>
      <form.AppForm>
        <form.Form className="flex flex-col gap-3">
          <form.AppField name="reason">
            {(field) => (
              <field.TextareaField
                label="Reason for the client"
                help={`Shown to ${request.entityName} with the request.`}
                autoFocus
              />
            )}
          </form.AppField>
          <div className="flex justify-end gap-2">
            <Button variant="tertiary" size="sm" disabled={deciding} onClick={onCancel}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              size="sm"
              loading={reject.isPending}
              disabled={deciding}
              focusableWhenDisabled
            >
              Reject request
            </Button>
          </div>
        </form.Form>
      </form.AppForm>
    </section>
  )
}
