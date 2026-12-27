import { withFieldGroup } from '@/web/components/form'
import { fieldErrorOf } from '@/web/components/form-context'
import { PhoneField } from '@/web/components/phone-field'

interface PhoneNumberProps {
  label: string
  help: string
  autoComplete: string
  /** The number's, which an error summary links to. */
  id: string
}

const NO_PROPS: PhoneNumberProps = { label: '', help: '', autoComplete: 'tel', id: '' }

/**
 * A phone number in a form: its dialling code and number, as one group (TanStack Form's withFieldGroup),
 * so each form maps it onto its own two fields, e.g. `fields={{ code: 'countryCode', number: 'mobile' }}`.
 */
export const PhoneNumberGroup = withFieldGroup({
  defaultValues: { code: '', number: '' },
  props: NO_PROPS,
  render: function PhoneNumber({ group, id, label, help, autoComplete }) {
    return (
      <group.AppField name="code">
        {(code) => (
          <group.AppField name="number">
            {(number) => (
              <PhoneField
                id={id}
                label={label}
                help={help || undefined}
                error={fieldErrorOf(number.state.meta.errors)}
                code={code.state.value}
                onCode={code.handleChange}
                number={number.state.value}
                onNumber={number.handleChange}
                autoComplete={autoComplete}
                required
              />
            )}
          </group.AppField>
        )}
      </group.AppField>
    )
  },
})
