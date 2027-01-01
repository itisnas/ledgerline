import { DETAILS_SOURCE, type CompanyDetailsAnswers } from '@/contract'
import { withForm } from '@/web/components/form'
import { useStore } from '@/web/components/form-context'
import { EnteredByHand, NO_ANSWERS } from './entered-details'
import { FromRegister } from './from-register'

/** Nothing picked or entered yet: what "Search Companies House instead" goes back to. */
export const NO_REGISTERED_DETAILS: CompanyDetailsAnswers = {
  source: undefined,
  legalName: undefined,
  companyNumber: undefined,
  incorporatedOn: undefined,
  sicCode: undefined,
  registeredAddress: undefined,
}

/**
 * The company as registered. Picked from Companies House, it is the register's and can't be changed
 * here (canvas); entered by hand, each field is the client's to fill in.
 */
export const RegisteredDetails = withForm({
  defaultValues: NO_ANSWERS,
  // Searching again is offered only where there is a register: the United Kingdom.
  props: { canSearchInstead: false, onSearchInstead: () => {} },
  render: function RegisteredDetails({ form, canSearchInstead, onSearchInstead }) {
    const answers = useStore(form.store, (state) => state.values)
    if (!answers.source) return null

    const fromRegister = answers.source === DETAILS_SOURCE.companies_house

    return (
      <section aria-labelledby="registered-details" className="card flex flex-col gap-3.5 p-4 shadow-none">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <h2 id="registered-details" className="text-card-title font-semibold">
            Registered details
          </h2>
          {fromRegister && <span className="chip-primary">From Companies House</span>}
          <span className="flex-1" />
          {fromRegister ? (
            <span className="text-caption text-ink-muted">Wrong? Update Companies House first.</span>
          ) : (
            canSearchInstead && (
              <button type="button" className="link text-caption" onClick={onSearchInstead}>
                Search Companies House instead
              </button>
            )
          )}
        </div>
        {fromRegister ? <FromRegister answers={answers} /> : <EnteredByHand form={form} />}
      </section>
    )
  },
})
