import { Check } from 'lucide-react'
import { useId } from 'react'
import { ApproveRequest, type CaseFile, type Me } from '@/contract'
import { RISK_RATING_LABEL } from '@/domain/compliance/labels'
import {
  approvalGaps,
  approverOf,
  approvalRefusal,
  approvalsNeeded,
  type ApprovalRefusal,
} from '@/domain/compliance/approval'
import { ToneBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { IconTip } from '@/web/components/icon-tip'
import { plural } from '@/web/lib/format'
import { RISK_TONE } from '@/web/lib/status'
import { useToggle } from '@/web/lib/use-toggle'
import { useApprove, useChecksSaving } from '../api'

/** Why the button is off, in the tooltip over it; the decision bar's hint says what is left. */
const REFUSED: Record<ApprovalRefusal, string> = {
  decided: 'This case is decided.',
  'sent back': 'Waiting on the client.',
  'not ready': 'Verify every section and resolve every hit first.',
  'not yours': 'Only the case’s reviewer can approve it.',
  'no lead': 'One of the two approvals must come from a compliance lead.',
  'approved already': 'Someone else must give the second approval.',
}

/** "Approve", or for a High risk case which of its two approvals this is (spec: four-eyes rule). */
function approveLabel(file: CaseFile) {
  if (approvalsNeeded(file.item.risk) === 1) return 'Approve'

  return `Approve (${file.approvals.length + 1} of 2)`
}

function Done({ children }: { children: string }) {
  return (
    <span className="flex items-center gap-2">
      <Check aria-hidden="true" className="size-4 text-success" />
      {children}
    </span>
  )
}

/** What was checked: the canvas's row of ticks and the risk. */
function Checked({ file }: { file: CaseFile }) {
  const hits = file.screening?.hits.length ?? 0

  return (
    <div className="flex items-center justify-between gap-2 text-table">
      <Done>{`All ${file.application.sections.length} sections verified`}</Done>
      <Done>{`${plural(hits, 'hit')} resolved`}</Done>
      <ToneBadge tone={RISK_TONE[file.item.risk]}>{`${RISK_RATING_LABEL[file.item.risk]} risk`}</ToneBadge>
    </div>
  )
}

interface ApproveFormProps {
  file: CaseFile
  formId: string
  onApprove: (approval: ApproveRequest) => void
}

function ApproveForm({ file, formId, onApprove }: ApproveFormProps) {
  const form = useAppForm({
    defaultValues: { note: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ApproveRequest },
    onSubmit: ({ value }) => onApprove(ApproveRequest.parse(value)),
  })
  const name = file.application.entityName

  return (
    <form.AppForm>
      <form.Form id={formId} className="flex flex-col gap-3.5 overflow-auto px-5 py-4.5">
        <Checked file={file} />
        <form.AppField name="note">
          {(field) => (
            <field.TextareaField
              label="Decision note"
              needed="required"
              help="Internal. Kept in the audit log."
              className="min-h-16"
            />
          )}
        </form.AppField>
        <p className="text-table text-ink-muted">
          {`${name} moves to Approved, then Active with its accounts. The client sees it straight away.`}
        </p>
      </form.Form>
    </form.AppForm>
  )
}

interface ApproveProps {
  file: CaseFile
  me: Me
}

/** The decision bar's Approve: a decision note, then Approved (canvas CmpWorkspace, `open="approve"`). */
export function Approve({ file, me }: ApproveProps) {
  const [open, dialog] = useToggle()
  const approve = useApprove(file.application.id)
  // Checks show at once but save in the background: an approval sent before them would be refused.
  const saving = useChecksSaving(file.application.id)
  const formId = useId()

  const gaps = approvalGaps(file.application, file.checks, file.screening)
  const refusal = approvalRefusal(file.item, approverOf(me), gaps, file.approvals)
  const label = approveLabel(file)
  const unavailable = saving ? 'Saving your checks…' : refusal && REFUSED[refusal]

  if (unavailable) {
    return (
      <IconTip label={unavailable}>
        <Button disabled focusableWhenDisabled>
          {label}
        </Button>
      </IconTip>
    )
  }

  const send = (approval: ApproveRequest) => approve.mutate(approval, { onSuccess: dialog.off })

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <DialogTrigger render={<Button />}>{label}</DialogTrigger>
      <DialogContent className="sm:max-w-120">
        <div className="card-header pe-14">
          <DialogTitle>{`Approve ${file.application.entityName}?`}</DialogTitle>
        </div>
        <ApproveForm file={file} formId={formId} onApprove={send} />
        <div className="sheet-footer">
          <DialogClose render={<Button variant="tertiary" />}>Cancel</DialogClose>
          <Button type="submit" form={formId} disabled={approve.isPending}>
            Approve
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
