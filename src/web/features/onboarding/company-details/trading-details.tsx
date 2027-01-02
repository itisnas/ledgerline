import { COUNTRIES } from '@/domain/onboarding/countries'
import { withForm } from '@/web/components/form'
import { fieldErrorOf, useStore } from '@/web/components/form-context'
import { PhoneField } from '@/web/components/phone-field'
import { fieldId } from '../sections/field-id'
import { TextAnswerField } from '../sections/section-fields'
import { NO_ANSWERS } from './entered-details'
import { TradingAddressSame } from './trading-address-same'

const UK_DIALLING_CODE = COUNTRIES.GB.diallingCode

/** How the company trades: the name, address, website and phone its customers know. */
export const TradingDetails = withForm({
  defaultValues: NO_ANSWERS,
  render: function TradingDetails({ form }) {
    const answers = useStore(form.store, (state) => state.values)
    const phoneCode = answers.phoneCode ?? UK_DIALLING_CODE

    /** The dialling code shown is the UK's until another is picked; it is kept once there is a number to go with it. */
    function typePhoneNumber(phoneNumber: string) {
      form.setFieldValue('phoneNumber', phoneNumber)
      form.setFieldValue('phoneCode', phoneCode)
    }

    return (
      <div className="form-grid">
        <form.AppField name="tradingName">
          {() => (
            <TextAnswerField
              label="Trading name"
              help="The name your customers know you by."
              autoComplete="organization"
            />
          )}
        </form.AppField>
        <form.AppField name="tradingAddressSame">{() => <TradingAddressSame />}</form.AppField>
        {answers.tradingAddressSame === false && (
          <form.AppField name="tradingAddress">
            {() => <TextAnswerField label="Trading address" autoComplete="street-address" className="col-span-2" />}
          </form.AppField>
        )}
        <form.AppField name="website">
          {() => <TextAnswerField label="Website" type="url" autoComplete="url" />}
        </form.AppField>
        <form.AppField name="phoneNumber">
          {(field) => (
            <PhoneField
              id={fieldId('phoneNumber')}
              label="Business phone"
              code={phoneCode}
              onCode={(picked) => form.setFieldValue('phoneCode', picked)}
              number={field.state.value ?? ''}
              onNumber={typePhoneNumber}
              error={fieldErrorOf(field.state.meta.errors)}
              autoComplete="tel"
            />
          )}
        </form.AppField>
      </div>
    )
  },
})
