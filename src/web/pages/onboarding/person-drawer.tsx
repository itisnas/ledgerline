import { Info } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiClient } from '@/web/api/client'
import { endpoints, PersonRole, type Application, type ApplicationPerson, type PersonDetails } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { applicablePerson, personName, personProblems, type PersonField } from '@/domain/people'
import { Button } from '@/web/components/button'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { FieldError } from '@/web/components/field'
import { PhoneField } from '@/web/components/phone-field'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { COUNTRIES } from '@/domain/countries'
import { fieldId } from './field-id'
import { CountryField, TextAnswer } from './section-fields'
import { usePeopleChange } from './use-people'

/** Who the drawer is open for: someone new, or a person already on the application. */
export type Editing = { person?: ApplicationPerson }

type PersonDrawerProps = { application: Application; editing: Editing | undefined; onClose: () => void }

/** The add-person drawer, also used to change someone's details (canvas OnbS4Drawer). */
export function PersonDrawer({ application, editing, onClose }: PersonDrawerProps) {
  return (
    <Sheet open={editing !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 data-[side=right]:w-[480px]">
        {editing && <PersonForm key={editing.person?.id ?? 'new'} application={application} person={editing.person} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  )
}

const NEW_PERSON: PersonDetails = {
  roles: [],
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  email: '',
  mobileCode: COUNTRIES['United Kingdom'].diallingCode,
  mobileNumber: '',
  homeAddress: '',
}

const ROLE_LABEL: Record<PersonRole, string> = { Director: 'Director', Owner: 'Owner (25% or more)', Signatory: 'Signatory' }

type PersonFormProps = { application: Application; person: ApplicationPerson | undefined; onClose: () => void }

function PersonForm({ application, person, onClose }: PersonFormProps) {
  const [details, setDetails] = useState<PersonDetails>(person ?? NEW_PERSON)
  const [checked, setChecked] = useState(false)
  const save = useSavePerson(application, person)
  const problems = checked ? personProblems(applicablePerson(details)) : []
  const problemOf = (field: PersonField) => problems.find((problem) => problem.field === field)?.message

  function submit() {
    const found = personProblems(applicablePerson(details))
    setChecked(true)
    if (found.length > 0) return focusFirst(found)

    save.mutate(details, { onSuccess: onClose, onError: () => toast.error('We couldn’t save their details. Try again.') })
  }

  return (
    <>
      <div className="flex items-center border-b border-line py-3.5 ps-5 pe-14">
        <SheetTitle>{person ? `Edit ${personName(person)}` : 'Add person'}</SheetTitle>
      </div>
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
        <RoleChoice entityName={application.entityName} value={details.roles} onChange={(roles) => setDetails((d) => ({ ...d, roles }))} error={problemOf('roles')} />
        {details.roles.includes('Owner') && (
          <TextAnswer
            field="ownership"
            label="Ownership (%)"
            type="number"
            value={details.ownership === undefined ? '' : String(details.ownership)}
            onChange={(share) => setDetails((d) => ({ ...d, ownership: share === '' ? undefined : Number(share) }))}
            error={problemOf('ownership')}
          />
        )}
        <div className="form-grid">
          <TextAnswer field="firstName" label="First name" value={details.firstName} onChange={(firstName) => setDetails((d) => ({ ...d, firstName }))} error={problemOf('firstName')} />
          <TextAnswer field="lastName" label="Last name" value={details.lastName} onChange={(lastName) => setDetails((d) => ({ ...d, lastName }))} error={problemOf('lastName')} />
          <TextAnswer field="dateOfBirth" label="Date of birth" type="date" value={details.dateOfBirth} onChange={(dateOfBirth) => setDetails((d) => ({ ...d, dateOfBirth }))} error={problemOf('dateOfBirth')} />
          <CountryField
            field="nationality"
            label="Nationality"
            value={details.nationality}
            onChange={(nationality) => setDetails((d) => ({ ...d, nationality }))}
            error={problemOf('nationality')}
            nameOf={(country) => COUNTRIES[country].nationality}
          />
          <TextAnswer
            field="email"
            label="Email"
            help="We send their ID check link here."
            value={details.email}
            onChange={(email) => setDetails((d) => ({ ...d, email }))}
            error={problemOf('email')}
            className="col-span-2"
          />
          <div className="col-span-2">
            <PhoneField
              id={fieldId('mobileNumber')}
              label="Mobile"
              code={details.mobileCode}
              onCode={(mobileCode) => setDetails((d) => ({ ...d, mobileCode }))}
              number={details.mobileNumber}
              onNumber={(mobileNumber) => setDetails((d) => ({ ...d, mobileNumber }))}
              error={problemOf('mobileNumber')}
              autoComplete="off"
            />
          </div>
          <TextAnswer
            field="homeAddress"
            label="Home address"
            value={details.homeAddress}
            onChange={(homeAddress) => setDetails((d) => ({ ...d, homeAddress }))}
            error={problemOf('homeAddress')}
            className="col-span-2"
          />
        </div>
        {!person && (
          <p className="info-banner">
            <Info aria-hidden="true" className="size-[18px] shrink-0 text-info" />
            After you save, send them an ID check link. It takes them about 3 minutes.
          </p>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-line px-5 py-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={submit} loading={save.isPending}>
          {person ? 'Save changes' : 'Save person'}
        </Button>
      </div>
    </>
  )
}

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

type RoleChoiceProps = { entityName: string; value: PersonRole[]; onChange: (roles: PersonRole[]) => void; error: string | undefined }

function RoleChoice({ entityName, value, onChange, error }: RoleChoiceProps) {
  const id = fieldId('roles')
  // In the contract's order, so unticking and ticking again leaves the roles as they were.
  const toggle = (role: PersonRole, on: boolean) => onChange(PersonRole.options.filter((r) => (r === role ? on : value.includes(r))))

  return (
    <fieldset id={id} tabIndex={-1} aria-describedby={describedBy(id, undefined, error)} className="flex flex-col gap-1.5 outline-none">
      <legend className="mb-1.5 text-table font-medium">Their role at {entityName}</legend>
      <div className="flex flex-wrap gap-4">
        {PersonRole.options.map((role) => (
          <label key={role} className="flex items-center gap-2 text-table">
            <Checkbox checked={value.includes(role)} onCheckedChange={(on) => toggle(role, on)} />
            {ROLE_LABEL[role]}
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  )
}
