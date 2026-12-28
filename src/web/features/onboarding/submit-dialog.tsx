import { useId } from 'react'
import type { Application } from '@/contract'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/web/components/alert-dialog'
import { Button } from '@/web/components/button'
import { useRenaming, useSendApplication, type Sending } from './api'
import { useToggle } from '@/web/lib/use-toggle'

type SendingCopy = {
  button: string
  question: string
  description: string
}

/** What each way of sending says (canvas OnbS7Confirm). */
const SENDING: Record<Sending, SendingCopy> = {
  submit: {
    button: 'Submit application',
    question: 'Submit',
    description:
      'You won’t be able to edit it while we review it. We usually reply within 2 working days and we’ll email you when there’s news.',
  },
  resubmit: {
    button: 'Resubmit application',
    question: 'Resubmit',
    description:
      'It goes straight back to the same reviewer, and you won’t be able to edit it while they look again. We’ll email you once the review is finished.',
  },
}

interface SubmitDialogProps {
  application: Application
  sending: Sending
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Asks before sending the application to compliance (canvas OnbS7Confirm). Submitted, it opens the overview. */
function SubmitDialog({ application, sending, open, onOpenChange }: SubmitDialogProps) {
  const copy = SENDING[sending]
  const submit = useSendApplication(application.id, sending)
  // Compliance reviews it under its name, so the client sees whether a new one saved before sending it.
  const renaming = useRenaming(application.id)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {copy.question} {application.entityName}’s application?
        </AlertDialogTitle>
        <AlertDialogDescription>{copy.description}</AlertDialogDescription>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending || renaming}>
            {copy.button}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface SubmitApplicationProps {
  application: Application
  /** Defaults to submit: only a sent-back application resubmits. */
  sending?: Sending
  /** Why it can't be submitted yet; none once it can. */
  reason: string | undefined
  /** Section 7 saves its declarations before asking. */
  save?: () => Promise<unknown>
}

/** "Submit application", with why it can't be pressed yet, and the question it asks before submitting. */
export function SubmitApplication({ application, sending = 'submit', reason, save }: SubmitApplicationProps) {
  const [asking, question] = useToggle()
  const reasonId = useId()

  async function saveThenAsk() {
    try {
      await save?.()
    } catch {
      // The save bar says it couldn't save; nothing is asked until the declarations are saved.
      return
    }

    question.on()
  }

  return (
    <>
      {reason && (
        <span id={reasonId} className="text-table text-ink-muted">
          {reason}
        </span>
      )}
      <Button
        disabled={reason !== undefined}
        focusableWhenDisabled
        aria-describedby={reason && reasonId}
        onClick={() => void saveThenAsk()}
      >
        {SENDING[sending].button}
      </Button>
      <SubmitDialog application={application} sending={sending} open={asking} onOpenChange={question.set} />
    </>
  )
}
