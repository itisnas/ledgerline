import { useIsMutating, useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useId } from 'react'
import { endpoints, type Application } from '@/contract'
import { apiClient } from '@/web/api/client'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/web/components/alert-dialog'
import { Button } from '@/web/components/button'
import { useStoreSavedApplication } from './api'
import { useToggle } from '@/web/lib/use-toggle'
import { toastOnFailure } from '@/web/api/query-client'
import { mutationKeys } from '@/web/api/query-keys'

/** Sending it to compliance the first time, or again once compliance's requests are answered. */
type Sending = 'submit' | 'resubmit'

type SendAction = {
  button: string
  question: string
  description: string
  failure: string
  send: (id: string) => Promise<Application>
}

/** What each way of sending says, and the call it makes (canvas OnbS7Confirm). */
const SENDING: Record<Sending, SendAction> = {
  submit: {
    button: 'Submit application',
    question: 'Submit',
    description:
      'You won’t be able to edit it while we review it. We usually reply within 2 working days and we’ll email you when there’s news.',
    failure: 'We couldn’t submit your application. Try again.',
    send: (id) => apiClient.send(endpoints.submitApplication, undefined, { params: { id } }),
  },
  resubmit: {
    button: 'Resubmit application',
    question: 'Resubmit',
    description:
      'It goes straight back to the same reviewer, and you won’t be able to edit it while they look again. We’ll email you once the review is finished.',
    failure: 'We couldn’t resubmit your application. Try again.',
    send: (id) => apiClient.send(endpoints.resubmitApplication, undefined, { params: { id } }),
  },
}

function useSendApplication(id: string, action: SendAction) {
  const navigate = useNavigate()
  const storeSaved = useStoreSavedApplication()

  return useMutation({
    mutationFn: () => action.send(id),
    onSuccess: (sent) => {
      storeSaved(sent)
      void navigate({ to: '/onboarding/$appId', params: { appId: sent.id } })
    },
    meta: toastOnFailure(action.failure),
  })
}

interface SubmitDialogProps {
  application: Application
  action: SendAction
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Asks before sending the application to compliance (canvas OnbS7Confirm). Submitted, it opens the overview. */
function SubmitDialog({ application, action, open, onOpenChange }: SubmitDialogProps) {
  const submit = useSendApplication(application.id, action)
  // Compliance reviews it under its name, so the client sees whether a new one saved before sending it.
  const renaming = useIsMutating({ mutationKey: mutationKeys.rename(application.id) }) > 0

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>
          {action.question} {application.entityName}’s application?
        </AlertDialogTitle>
        <AlertDialogDescription>{action.description}</AlertDialogDescription>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending || renaming}>
            {action.button}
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
      <SubmitDialog application={application} action={SENDING[sending]} open={asking} onOpenChange={question.set} />
    </>
  )
}
