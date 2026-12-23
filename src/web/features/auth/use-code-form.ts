import { useStore } from '@tanstack/react-form'
import { CODE_PROBLEM, isVerificationCode } from '@/domain/account/accounts'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField } from '@/web/components/form-context'

/** The six-digit rule the API checks too. */
const sixDigits = ({ value }: { value: { code: string } }) =>
  errorsByField(isVerificationCode(value.code) ? [] : [{ field: 'code', message: CODE_PROBLEM }])

/**
 * A form for a six-digit code, sent with `send`. It also says whether the code is still too short to send.
 * A failed check shows its error above the button and keeps the code, so the form only waits for it to finish.
 */
export function useCodeForm(send: (code: string) => Promise<unknown>) {
  const form = useAppForm({
    defaultValues: { code: '' },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: sixDigits },
    onSubmit: ({ value }) => send(value.code).catch(() => undefined),
  })
  const incomplete = useStore(form.store, (state) => state.values.code.length < 6)

  return { form, incomplete }
}
