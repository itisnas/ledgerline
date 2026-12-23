import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Application } from '@/contract'
import { ownershipTotal } from '@/domain/onboarding/people'
import { Button } from '@/web/components/button'
import { OwnershipCard } from './ownership-card'
import { PersonCard } from './person-card'
import { PersonDrawer, type Editing } from './person-drawer'
import { SectionFrame } from './section-frame'
import { useLiveApplication, usePeopleSave } from './use-people'
import { useLeaveAfterSaving, useOpenNext } from './use-section-form'

/** Section 4: everyone the business must name, each with their own ID check. */
export function PeopleSection({ application: loaded }: { application: Application }) {
  const application = useLiveApplication(loaded)
  const [editing, setEditing] = useState<Editing>()
  const warningRef = useRef<HTMLParagraphElement>(null)
  const save = usePeopleSave(application)

  /** More than 100% owned can't be right, so "Save and continue" stays and points at the warning. */
  function stopForOwnership() {
    if (ownershipTotal(application.people) <= 100) return false

    warningRef.current?.focus()

    return true
  }

  const openNext = useOpenNext(application, 'People')
  const leave = useLeaveAfterSaving(application, save, (saved) => (stopForOwnership() ? undefined : openNext(saved)))

  return (
    <SectionFrame form={{ application, section: 'People', save, leave }}>
      {application.people.map((person) => (
        <PersonCard key={person.id} application={application} person={person} onEdit={() => setEditing({ person })} />
      ))}
      <OwnershipCard people={application.people} warningRef={warningRef} />
      <Button variant="secondary" className="self-start" onClick={() => setEditing({})}>
        <Plus aria-hidden="true" className="size-4" />
        Add person
      </Button>
      <PersonDrawer application={application} editing={editing} onClose={() => setEditing(undefined)} />
    </SectionFrame>
  )
}
