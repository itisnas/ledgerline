import { TriangleAlert } from 'lucide-react'
import { useId } from 'react'
import { z } from 'zod'
import { RejectionCategory, RejectRequest, type CaseFile, type Me } from '@/contract'
import { REJECTION_CATEGORY_LABEL } from '@/domain/compliance/labels'
import { rejectionRefusal, type RejectionRefusal } from '@/domain/compliance/approval'
import { Button } from '@/web/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { FieldError } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { IconTip } from '@/web/components/icon-tip'
import { RadioCards, RadioRow } from '@/web/components/radio-cards'
import { useToggle } from '@/web/lib/use-toggle'
import { useReject } from '../api'

/** Why the button is off, in the tooltip over it. */
const REFUSED: Record<RejectionRefusal, string> = {
  'not yours': 'Only the case’s reviewer can reject it.',
  decided: 'This case is decided.',
  'sent back': 'Waiting on the client.',
}

function ReasonField() {
  const { value, onChange, error } = useBoundField<RejectionCategory | undefined>()
  const id = useId()

  return (
    <fieldset className="flex flex-col" aria-describedby={error ? `${id}-error` : undefined}>
      <legend id={id} className="mb-1.5 text-table font-medium">
        Reason
      </legend>
      <RadioCards
        aria-labelledby={id}
        value={value ?? null}
        onValueChange={(reason) => onChange(RejectionCategory.parse(reason))}
        aria-invalid={error ? true : undefined}
        className="grid-cols-1 gap-1.5"
      >
        {RejectionCategory.options.map((reason) => (
          <RadioRow key={reason} value={reason} label={REJECTION_CATEGORY_LABEL[reason]} />
        ))}
      </RadioCards>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </fieldset>
  )
}

/** Nothing is chosen at first; submitting holds the answers to the API's own rule, and says so in its words. */
const RejectDraft = z.object({ reason: RejectionCategory.optional(), message: z.string(), note: z.string() })
type RejectDraft = z.infer<typeof RejectDraft>

const RejectFields = RejectDraft.pipe(RejectRequest)

const NOTHING_YET: RejectDraft = { reason: undefined, message: '', note: '' }

interface RejectFormProps {
  formId: string
  onReject: (rejection: RejectRequest) => void
}

function RejectForm({ formId, onReject }: RejectFormProps) {
  const form = useAppForm({
    defaultValues: NOTHING_YET,
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: RejectFields },
    onSubmit: ({ value }) => onReject(RejectFields.parse(value)),
  })

  return (
    <form.AppForm>
      <form.Form id={formId} className="flex flex-col gap-3.5 overflow-auto px-5 py-4.5">
        <p className="danger-banner flex items-center gap-2.5 px-3 py-2">
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-danger" />
          Rejection is final. The client can’t resubmit this application.
        </p>
        <form.AppField name="reason">{() => <ReasonField />}</form.AppField>
        <form.AppField name="message">
          {(field) => (
            <field.TextareaField
              label="Explanation for the client"
              help="Shown on their application, word for word."
              className="min-h-16"
            />
          )}
        </form.AppField>
        <form.AppField name="note">
          {(field) => <field.TextareaField label="Internal note" className="min-h-14" />}
        </form.AppField>
      </form.Form>
    </form.AppForm>
  )
}

const LABEL = 'Reject…'

interface RejectProps {
  file: CaseFile
  me: Me
}

/** The decision bar's Reject: a reason, the client's explanation and a note, then Rejected for good (canvas CmpWorkspace). */
export function Reject({ file, me }: RejectProps) {
  const [open, dialog] = useToggle()
  const reject = useReject(file.application.id)
  const formId = useId()
  const refusal = rejectionRefusal(file.item, me.id)

  if (refusal) {
    return (
      <IconTip label={REFUSED[refusal]}>
        <Button variant="secondary" className="text-danger" disabled focusableWhenDisabled>
          {LABEL}
        </Button>
      </IconTip>
    )
  }

  const send = (rejection: RejectRequest) => reject.mutate(rejection, { onSuccess: dialog.off })

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <DialogTrigger render={<Button variant="secondary" className="text-danger" />}>{LABEL}</DialogTrigger>
      <DialogContent>
        <div className="card-header pe-14">
          <DialogTitle>{`Reject ${file.application.entityName}?`}</DialogTitle>
        </div>
        <RejectForm formId={formId} onReject={send} />
        <div className="sheet-footer">
          <DialogClose render={<Button variant="tertiary" />}>Cancel</DialogClose>
          <Button type="submit" form={formId} variant="destructive" disabled={reject.isPending}>
            Reject application
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
