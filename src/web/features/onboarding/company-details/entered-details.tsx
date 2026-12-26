import type { CompanyDetailsAnswers } from '@/contract'
import { withForm } from '@/web/components/form'
import { TextAnswerField } from '../sections/section-fields'

export const NO_ANSWERS: CompanyDetailsAnswers = {}

/** The registered details, typed in: each a field of the section's form (TanStack Form's withForm). */
export const EnteredByHand = withForm({
  defaultValues: NO_ANSWERS,
  render: function EnteredByHand({ form }) {
    return (
      <div className="form-grid">
        <form.AppField name="legalName">{() => <TextAnswerField label="Legal name" />}</form.AppField>
        <form.AppField name="companyNumber">{() => <TextAnswerField label="Company number" mono />}</form.AppField>
        <form.AppField name="incorporatedOn">
          {() => <TextAnswerField label="Incorporation date" type="date" />}
        </form.AppField>
        <form.AppField name="sicCode">{() => <TextAnswerField label="SIC code" help="Optional." />}</form.AppField>
        <form.AppField name="registeredAddress">
          {() => <TextAnswerField label="Registered address" className="col-span-2" />}
        </form.AppField>
      </div>
    )
  },
})
