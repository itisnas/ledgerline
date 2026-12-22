import { Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Application } from '@/contract'
import { ownershipTotal } from '@/domain/people'
import { Button } from '@/web/components/button'
import { OwnershipCard } from './ownership-card'
import { PersonCard } from './person-card'
import { PersonDrawer, type Editing } from './person-drawer'
import { SectionFrame } from './section-frame'
import { useLiveApplication, usePeopleSave } from './use-people'
import { useLeaveAfterSaving } from './use-section-form'
import { WhyWeAsk } from './why-we-ask'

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

  const leave = useLeaveAfterSaving(application, 'People', save, stopForOwnership)

  return (
    <SectionFrame
      form={{ application, section: 'People', save, leave }}
      intro="Add every director, everyone who owns 25% or more, and anyone who’ll sign for the business. Each person verifies their own identity."
      aside={
        <WhyWeAsk title="Who counts">
          <p>A person with significant control owns or controls 25% or more of the business, directly or through other companies.</p>
          <p>Each person gets their own link to verify their ID. You can’t do it for them.</p>
        </WhyWeAsk>
      }
    >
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
