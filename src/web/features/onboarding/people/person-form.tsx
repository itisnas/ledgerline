import { Info } from 'lucide-react'
import { endpoints, type Application, type ApplicationPerson, type PersonDetails, type PersonRole } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { applicablePerson, personName, personProblems, rolesFor, type PersonField } from '@/domain/onboarding/people'
import { apiClient } from '@/web/api/client'
import { Button } from '@/web/components/button'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField } from '@/web/components/form-context'
import { SheetTitle } from '@/web/components/sheet'
import { toast } from '@/web/lib/toast'
import { fieldId } from '../sections/field-id'
import { NO_DETAILS, PersonFields } from './person-fields'
import { usePeopleChange } from '../use-people'

/** The drawer is both add and edit, so one save chooses its endpoint by whether the person exists yet. */
function useSavePerson(application: Application, person: ApplicationPerson | undefined) {
  const id = application.id

  return usePeopleChange(id, (details: PersonDetails) =>
    person
      ? apiClient.send(endpoints.updatePerson, details, { params: { id, personId: person.id } })
      : apiClient.send(endpoints.addPerson, details, { params: { id } }),
  )
}

/** Moves focus to the first detail to fix, so the client starts there. */
function focusFirst(problems: FieldProblem<PersonField>[]) {
  document.getElementById(fieldId(problems[0].field))?.focus()
}

/** Their details as the drawer opens them: without a role the business no longer has, which goes when they're saved. */
function startingDetails(person: ApplicationPerson | undefined, roles: PersonRole[]): PersonDetails {
  if (!person) return NO_DETAILS

  return { ...person, roles: person.roles.filter((role) => roles.includes(role)) }
}

interface PersonFormProps {
  application: Application
  person: ApplicationPerson | undefined
  onClose: () => void
}

/** Their details, to add or edit: checked by the rule the server runs, then saved. */
export function PersonForm({ application, person, onClose }: PersonFormProps) {
  const save = useSavePerson(application, person)
  const { business } = application.entityType
  const roles = rolesFor(business)
  // What the details still need, by the rule the server runs too.
  const problemsOf = (value: PersonDetails) => personProblems(applicablePerson(value), business)
  const form = useAppForm({
    defaultValues: startingDetails(person, roles),
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ({ value }) => errorsByField(problemsOf(value)) },
    onSubmitInvalid: ({ value }) => focusFirst(problemsOf(value)),
    onSubmit: ({ value }) =>
      // Closed only while still on screen: after Back, closing would bring this page's address back.
      save.mutateAsync(value, { onSuccess: onClose }).catch(() => {
        toast.error('We couldn’t save their details. Try again.')
      }),
  })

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
        <div className="sheet-footer">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <form.SubmitButton busy={person ? 'Save changes' : 'Save person'} size="default">
            {person ? 'Save changes' : 'Save person'}
          </form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
