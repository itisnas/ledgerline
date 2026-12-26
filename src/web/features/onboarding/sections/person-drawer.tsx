import { Info } from 'lucide-react'
import type { RefObject } from 'react'
import { useStore } from '@tanstack/react-form'
import { toast } from 'sonner'
import { apiClient } from '@/web/api/client'
import { endpoints, type Application, type ApplicationPerson, type PersonDetails, type PersonRole } from '@/contract'
import type { FieldProblem } from '@/domain/field-problem'
import { applicablePerson, personName, personProblems, rolesFor, type PersonField } from '@/domain/onboarding/people'
import { Button } from '@/web/components/button'
import { Checkbox } from '@/web/components/checkbox'
import { describedBy } from '@/web/components/described-by'
import { FieldError } from '@/web/components/field'
import { PhoneNumberGroup } from '@/web/components/phone-number-group'
import { errorsByField, fieldErrorOf, useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { fieldId } from './field-id'
import { CountryField, TextAnswer, TextAnswerField } from './section-fields'
import { usePeopleChange } from './use-people'

const NO_DETAILS: PersonDetails = {
  roles: [],
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  email: '',
  mobileCode: COUNTRIES['United Kingdom'].diallingCode,
  mobileNumber: '',
  homeAddress: '',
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

const ROLE_LABEL: Record<PersonRole, string> = {
  Director: 'Director',
  Proprietor: 'Proprietor',
  Partner: 'Partner',
  Owner: 'Owner (25% or more)',
  Signatory: 'Signatory',
}

type RoleChoiceProps = { entityName: string; roles: PersonRole[] }

/** The person's roles, from those the business has. */
function RoleChoice({ entityName, roles }: RoleChoiceProps) {
  const { value, onChange, error } = useBoundField<PersonRole[]>()
  const id = fieldId('roles')
  // In the offered order, so unticking and ticking again leaves the roles as they were.
  const toggle = (role: PersonRole, on: boolean) => onChange(roles.filter((r) => (r === role ? on : value.includes(r))))

  return (
    <fieldset
      id={id}
      tabIndex={-1}
      aria-describedby={describedBy(id, undefined, error)}
      className="flex flex-col gap-1.5 outline-none"
    >
      <legend className="mb-1.5 text-table font-medium">Their role at {entityName}</legend>
      <div className="flex flex-wrap gap-4">
        {roles.map((role) => (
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

type PersonFormProps = { application: Application; person: ApplicationPerson | undefined; onClose: () => void }

/** Their details as the drawer opens them: without a role the business no longer has, which goes when they're saved. */
function startingDetails(person: ApplicationPerson | undefined, roles: PersonRole[]): PersonDetails {
  if (!person) return NO_DETAILS

  return { ...person, roles: person.roles.filter((role) => roles.includes(role)) }
}

function PersonForm({ application, person, onClose }: PersonFormProps) {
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
  const isOwner = useStore(form.store, (state) => state.values.roles.includes('Owner'))

  return (
    <form.AppForm>
      <form.Form className="flex min-h-0 flex-1 flex-col">
        <div className="flex items-center border-b border-line py-3.5 ps-5 pe-14">
          <SheetTitle>{person ? `Edit ${personName(person)}` : 'Add person'}</SheetTitle>
        </div>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
          <form.AppField name="roles">
            {() => <RoleChoice entityName={application.entityName} roles={roles} />}
          </form.AppField>
          {isOwner && (
            <form.AppField name="ownership">
              {(field) => (
                <TextAnswer
                  field="ownership"
                  label="Ownership (%)"
                  type="number"
                  value={field.state.value === undefined ? '' : String(field.state.value)}
                  onChange={(share) => field.handleChange(share === '' ? undefined : Number(share))}
                  error={fieldErrorOf(field.state.meta.errors)}
                />
              )}
            </form.AppField>
          )}
          <div className="form-grid">
            <form.AppField name="firstName">{() => <TextAnswerField label="First name" />}</form.AppField>
            <form.AppField name="lastName">{() => <TextAnswerField label="Last name" />}</form.AppField>
            <form.AppField name="dateOfBirth">
              {() => <TextAnswerField label="Date of birth" type="date" />}
            </form.AppField>
            <form.AppField name="nationality">
              {() => <CountryField label="Nationality" nameOf={(country) => COUNTRIES[country].nationality} />}
            </form.AppField>
            <form.AppField name="email">
              {() => <TextAnswerField label="Email" help="We send their ID check link here." className="col-span-2" />}
            </form.AppField>
            <div className="col-span-2">
              <PhoneNumberGroup
                form={form}
                fields={{ code: 'mobileCode', number: 'mobileNumber' }}
                id={fieldId('mobileNumber')}
                label="Mobile"
                help=""
                autoComplete="off"
              />
            </div>
            <form.AppField name="homeAddress">
              {() => <TextAnswerField label="Home address" className="col-span-2" />}
            </form.AppField>
          </div>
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

type PersonDrawerProps = {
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
