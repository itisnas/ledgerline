import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { endpoints, type Application } from '@/contract'
import { apiClient } from '@/web/api/client'
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/web/components/alert-dialog'
import { Button } from '@/web/components/button'
import { useStoreSavedApplication } from './use-section-save'

export const COMPLETE_ALL_SECTIONS = 'Complete all sections to submit'

type SubmitApplicationProps = {
  application: Application
  /** Why it can't be submitted yet; none once it can. */
  reason: string | undefined
  /** Section 7 saves its declarations before asking. */
  save?: () => Promise<unknown>
}

/** "Submit application", with why it can't be pressed yet, and the question it asks before submitting. */
export function SubmitApplication({ application, reason, save }: SubmitApplicationProps) {
  const [asking, setAsking] = useState(false)
  const reasonId = useId()

  async function saveThenAsk() {
    try {
      await save?.()
    } catch {
      // The save bar says it couldn't save; nothing is asked until the declarations are saved.
      return
    }

    setAsking(true)
  }

  return (
    <>
      {reason && (
        <span id={reasonId} className="text-table text-ink-muted">
          {reason}
        </span>
      )}
      <Button disabled={reason !== undefined} focusableWhenDisabled aria-describedby={reason && reasonId} onClick={() => void saveThenAsk()}>
        Submit application
      </Button>
      <SubmitDialog application={application} open={asking} onOpenChange={setAsking} />
    </>
  )
}

type SubmitDialogProps = { application: Application; open: boolean; onOpenChange: (open: boolean) => void }

/** Asks before sending the application to compliance (canvas OnbS7Confirm). Submitted, it opens the overview. */
function SubmitDialog({ application, open, onOpenChange }: SubmitDialogProps) {
  const submit = useSubmitApplication(application.id)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>Submit {application.entityName}’s application?</AlertDialogTitle>
        <AlertDialogDescription>
          You won’t be able to edit it while we review it. We usually reply within 2 working days and we’ll email you when there’s news.
        </AlertDialogDescription>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={() => submit.mutate()} loading={submit.isPending}>
            Submit application
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function useSubmitApplication(id: string) {
  const navigate = useNavigate()
  const storeSaved = useStoreSavedApplication()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.submitApplication, undefined, { params: { id } }),
    onSuccess: (submitted) => {
      storeSaved(submitted)
      void navigate({ to: '/onboarding/$appId', params: { appId: submitted.id } })
    },
    onError: () => toast.error('We couldn’t submit your application. Try again.'),
  })
}
