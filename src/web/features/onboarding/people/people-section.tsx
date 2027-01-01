import { Plus } from 'lucide-react'
import { useRef } from 'react'
import { SECTION, type Application } from '@/contract'
import { isEditable } from '@/domain/onboarding/applications'
import { ownershipTotal } from '@/domain/onboarding/people'
import { Button } from '@/web/components/button'
import { NEW_PERSON, type OpenPersonProps } from './open-person'
import { OwnershipCard } from './ownership-card'
import { PersonCard } from './person-card'
import { PersonDrawer } from './person-drawer'
import { SectionFrame } from '../sections/section-frame'
import { useLiveApplication } from '../use-live-application'
import { usePeopleSaving } from '../api'
import { useLeaveAfterSaving, useOpenNext } from '../sections/use-section-form'
import type { SectionSave } from '../sections/use-section-save'

/**
 * The footer's save state. Each change to the people is saved as it is made, so nothing is ever
 * left unsaved; "Saving…" shows while one is on its way.
 */
function usePeopleSave(application: Application): SectionSave {
  const saving = usePeopleSaving(application.id)

  return { saved: application, unsaved: 0, saving, failed: false, flush: () => Promise.resolve(application) }
}

interface PeopleSectionProps extends OpenPersonProps {
  application: Application
}

/** Section 4: everyone the business must name, each with their own ID check. */
export function PeopleSection({ application: loaded, openPerson, onOpenPerson }: PeopleSectionProps) {
  const application = useLiveApplication(loaded)
  // A link opens nothing once the application can't be changed: with compliance, or closed.
  const drawerFor = isEditable(application) ? openPerson : undefined
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const warningRef = useRef<HTMLParagraphElement>(null)
  const save = usePeopleSave(application)

  /** More than 100% owned can't be right, so "Save and continue" stays and points at the warning. */
  function stopForOwnership() {
    if (ownershipTotal(application.people) <= 100) return false

    warningRef.current?.focus()

    return true
  }

  const openNext = useOpenNext(application, SECTION.people)
  const leave = useLeaveAfterSaving(application, save, (saved) => (stopForOwnership() ? undefined : openNext(saved)))

  return (
    <SectionFrame form={{ application, section: SECTION.people, save, leave }}>
      {application.people.map((person) => (
        <PersonCard
          key={person.id}
          application={application}
          person={person}
          editing={drawerFor === person.id}
          onEdit={() => onOpenPerson(person.id)}
          onClose={() => onOpenPerson()}
        />
      ))}
      <OwnershipCard people={application.people} warningRef={warningRef} />
      <Button ref={addButtonRef} variant="secondary" className="self-start" onClick={() => onOpenPerson(NEW_PERSON)}>
        <Plus aria-hidden="true" className="size-4" />
        Add person
      </Button>
      <PersonDrawer
        application={application}
        open={drawerFor === NEW_PERSON}
        onClose={() => onOpenPerson()}
        finalFocus={addButtonRef}
      />
    </SectionFrame>
  )
}
