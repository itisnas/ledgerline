import type { RefObject } from 'react'
import type { Application, ApplicationPerson } from '@/contract'
import { Sheet, SheetContent } from '@/web/components/sheet'
import { PersonForm } from './person-form'

interface PersonDrawerProps {
  application: Application
  /** Nobody when adding someone. */
  person?: ApplicationPerson
  open: boolean
  onClose: () => void
  /** Takes focus once closed: a drawer opened by a link has nothing to go back to. */
  finalFocus: RefObject<HTMLButtonElement | null>
}

/** The add-person drawer, also used to change someone's details (canvas OnbS4Drawer). */
export function PersonDrawer({ application, person, open, onClose, finalFocus }: PersonDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <SheetContent finalFocus={finalFocus} className="gap-0 data-[side=right]:w-120">
        {open && <PersonForm application={application} person={person} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}
