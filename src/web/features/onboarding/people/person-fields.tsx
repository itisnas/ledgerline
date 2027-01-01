import { PERSON_ROLE, type PersonDetails } from '@/contract'
import { COUNTRIES } from '@/domain/onboarding/countries'
import { withForm } from '@/web/components/form'
import { fieldErrorOf, useStore } from '@/web/components/form-context'
import { PhoneNumberGroup } from '@/web/components/phone-number-group'
import { fieldId } from '../sections/field-id'
import { CountryField, TextAnswer, TextAnswerField } from '../sections/section-fields'
import { RoleChoice, type RoleChoiceProps } from './role-choice'

export const NO_DETAILS: PersonDetails = {
  roles: [],
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  email: '',
  mobileCode: COUNTRIES.GB.diallingCode,
  mobileNumber: '',
  homeAddress: '',
}

const NO_PROPS: RoleChoiceProps = { entityName: '', roles: [] }

/** Every question about a person: their share only for an owner. */
export const PersonFields = withForm({
  defaultValues: NO_DETAILS,
  props: NO_PROPS,
  render: function PersonFields({ form, entityName, roles }) {
    const isOwner = useStore(form.store, (state) => state.values.roles.includes(PERSON_ROLE.owner))

    return (
      <>
        <form.AppField name="roles">{() => <RoleChoice entityName={entityName} roles={roles} />}</form.AppField>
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
      </>
    )
  },
})
