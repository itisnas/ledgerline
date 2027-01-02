import { Info } from 'lucide-react'
import { useState } from 'react'
import type { Application, ApplicationPerson, PersonDetails, PersonRole } from '@/contract'
import { applicablePerson, personName, personProblems, rolesFor, type PersonField } from '@/domain/onboarding/people'
import { isStale } from '@/web/api/client'
import { Button } from '@/web/components/button'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField } from '@/web/components/form-context'
import { SheetTitle } from '@/web/components/sheet'
import { fieldId } from '../sections/field-id'
import { NO_DETAILS, PersonFields } from './person-fields'
import { useLoadLatest, useSavePerson } from '../api'

const focusField = (field: PersonField) => document.getElementById(fieldId(field))?.focus()

/** Their details as the drawer opens them: without a role the business no longer has, which goes when they're saved. */
function startingDetails(person: ApplicationPerson | undefined, roles: PersonRole[]): PersonDetails {
  if (!person) return NO_DETAILS

  return { ...person, roles: person.roles.filter((role) => roles.includes(role)) }
}

interface LoadLatestButtonProps {
  appId: string
  onLoaded: (latest: Application) => void
}

/** In place of Save, once saving would overwrite newer details. */
function LoadLatestButton({ appId, onLoaded }: LoadLatestButtonProps) {
  const loadLatest = useLoadLatest(appId)

  return (
    <Button
      autoFocus
      onClick={() => loadLatest.mutate(undefined, { onSuccess: onLoaded })}
      loading={loadLatest.isPending}
    >
      Load latest
    </Button>
  )
}

interface PersonFormProps {
  application: Application
  person: ApplicationPerson | undefined
  onClose: () => void
}

/** Their details, to add or edit: checked by the rule the server runs, then saved. */
export function PersonForm({ application, person: current, onClose }: PersonFormProps) {
  // As the drawer opened them: the page behind it can fetch newer ones, which saving these would overwrite unseen.
  const [person, setPerson] = useState(current)
  const save = useSavePerson(application.id, person)
  const { business } = application.entityType
  const roles = rolesFor(business)
  const changedElsewhere = isStale(save.error)
  // What the details still need, by the rule the server runs too.
  const problemsOf = (value: PersonDetails) => personProblems(applicablePerson(value), business)
  const form = useAppForm({
    defaultValues: startingDetails(person, roles),
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ({ value }) => errorsByField(problemsOf(value)) },
    onSubmitInvalid: ({ value }) => focusField(problemsOf(value)[0].field), // the first to fix
    onSubmit: ({ value }) =>
      // Closed only while still on screen: after Back, closing would bring this page's address back.
      save.mutateAsync(value, { onSuccess: onClose }).catch(() => undefined),
  })

  const startAgain = ({ people }: Application) => {
    const loaded = people.find(({ id }) => id === person?.id)
    // Taken off the application somewhere else, so there is nobody left to change.
    if (!loaded) return onClose()

    setPerson(loaded)
    save.reset()
    form.reset(startingDetails(loaded, roles))
    focusField('firstName')
  }

  return (
    <form.AppForm>
      <form.Form className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center border-b border-line py-3.5 ps-5 pe-14">
          <SheetTitle>{person ? `Edit ${personName(person)}` : 'Add person'}</SheetTitle>
        </div>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          <PersonFields form={form} entityName={application.entityName} roles={roles} />
          {!person && (
            <p className="info-banner">
              <Info aria-hidden="true" className="size-4.5 shrink-0 text-info" />
              After you save, send them an ID check link. It takes them about 3 minutes.
            </p>
          )}
        </div>
        {changedElsewhere && (
          <p role="alert" className="warning-banner mx-5 mb-4">
            Their details were changed somewhere else. Loading the latest replaces what’s here.
          </p>
        )}
        <div className="sheet-footer">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          {changedElsewhere ? (
            <LoadLatestButton appId={application.id} onLoaded={startAgain} />
          ) : (
            <form.SubmitButton busy={person ? 'Save changes' : 'Save person'} size="default">
              {person ? 'Save changes' : 'Save person'}
            </form.SubmitButton>
          )}
        </div>
      </form.Form>
    </form.AppForm>
  )
}
