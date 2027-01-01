import { useBlocker } from '@tanstack/react-router'
import { toast } from '@/web/lib/toast'
import type { SectionName } from '@/contract'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/web/components/alert-dialog'
import { isStale } from '@/web/api/client'
import { Button } from '@/web/components/button'
import { plural } from '@/web/lib/format'
import { useToggle } from '@/web/lib/use-toggle'

interface LeaveDialogProps {
  section: SectionName
  /** How many answers aren't saved yet. Leaving is asked about only while there are some. */
  unsaved: number
  save: () => Promise<unknown>
}

/** Asks before leaving a section page with unsaved answers: leave anyway, stay, or save and leave. */
export function LeaveDialog({ section, unsaved, save }: LeaveDialogProps) {
  const blocker = useBlocker({ shouldBlockFn: () => unsaved > 0, enableBeforeUnload: unsaved > 0, withResolver: true })
  const [saving, savingState] = useToggle()
  if (blocker.status !== 'blocked') return null

  async function saveAndLeave() {
    if (blocker.status !== 'blocked') return

    savingState.on()
    try {
      await save()
      blocker.proceed()
    } catch (error) {
      // Back on the page, the save bar says so and offers the latest.
      if (isStale(error)) return blocker.reset()

      toast.error('We couldn’t save your answers. Try again, or leave without saving.')
    } finally {
      savingState.off()
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && blocker.reset()}>
      <AlertDialogContent>
        <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
        <AlertDialogDescription>
          You’ve changed {plural(unsaved, 'answer')} in {SECTION_LABEL[section]} since it was last saved. If you leave
          now, those changes are lost.
        </AlertDialogDescription>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" onClick={blocker.proceed}>
            Leave without saving
          </Button>
          <Button variant="secondary" onClick={blocker.reset}>
            Stay on this page
          </Button>
          <Button onClick={() => void saveAndLeave()} loading={saving}>
            Save and leave
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
