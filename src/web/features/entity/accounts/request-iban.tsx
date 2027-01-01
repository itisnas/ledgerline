import { Info, Plus } from 'lucide-react'
import { useId } from 'react'
import { toast } from '@/web/lib/toast'
import { z } from 'zod'
import { AccountPurpose, Currency, RequestVirtualIban } from '@/contract'
import { useRefusal } from '@/web/components/refusal'
import { Button } from '@/web/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useToggle } from '@/web/lib/use-toggle'
import { ACCOUNT_PURPOSE_LABEL } from '@/web/lib/banking-labels'
import { useRequestIban } from '../api'
import { ChoiceField, DefaultCurrencyField } from '../choice-field'

const PURPOSE_ITEMS = AccountPurpose.options.map((purpose) => ({
  value: purpose,
  label: ACCOUNT_PURPOSE_LABEL[purpose],
}))

const CURRENCY_HELP = `You can hold any of ${Currency.options.length} currencies in it.`

/** Nothing is chosen for its purpose at first; submitting holds the answers to the API's own rule. */
const IbanDraft = z.object({ name: z.string(), purpose: AccountPurpose.optional(), currency: Currency })
type IbanDraft = z.infer<typeof IbanDraft>

const IbanFields = IbanDraft.pipe(RequestVirtualIban)

const NOTHING_YET: IbanDraft = { name: '', purpose: undefined, currency: 'GBP' }

interface IbanFormProps {
  formId: string
  onRequest: (asked: RequestVirtualIban) => void
}

function IbanForm({ formId, onRequest }: IbanFormProps) {
  const form = useAppForm({
    defaultValues: NOTHING_YET,
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: IbanFields },
    onSubmit: ({ value }) => onRequest(IbanFields.parse(value)),
  })

  return (
    <form.AppForm>
      <form.Form id={formId} className="flex flex-col gap-3.5">
        <form.AppField name="name">
          {(field) => <field.TextField label="Account name" help="Shown on statements and to your team." />}
        </form.AppField>
        <form.AppField name="purpose">
          {() => <ChoiceField label="What it’s for" items={PURPOSE_ITEMS} />}
        </form.AppField>
        <form.AppField name="currency">{() => <DefaultCurrencyField help={CURRENCY_HELP} />}</form.AppField>
      </form.Form>
    </form.AppForm>
  )
}

function RequestLabel() {
  return (
    <>
      <Plus aria-hidden="true" className="size-4" />
      Request virtual IBAN
    </>
  )
}

/**
 * "Request virtual IBAN" and its dialog: a name, what it's for and a currency, then a Pending card until compliance
 * decides (canvas Accounts). Under a Can that says no, the same button, disabled.
 */
export function RequestIban({ entityId }: { entityId: string }) {
  const [open, dialog] = useToggle()
  const request = useRequestIban(entityId)
  const formId = useId()
  const refused = useRefusal()

  if (refused) {
    return (
      <Button variant="primary">
        <RequestLabel />
      </Button>
    )
  }

  const send = (asked: RequestVirtualIban) =>
    request.mutate(asked, {
      onSuccess: (sent) => {
        dialog.off()
        toast.success(`${sent.name} requested`, {
          description: 'Compliance usually reviews it within one working day.',
        })
      },
    })

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <DialogTrigger render={<Button variant="primary" />}>
        <RequestLabel />
      </DialogTrigger>
      <DialogContent className="w-110 gap-3.5 overflow-y-auto p-5">
        <DialogTitle className="pe-10">Request a virtual IBAN</DialogTitle>
        <p className="text-table text-ink-muted">
          A new account with its own IBAN, account number and sort code. Ledgerline compliance reviews each request.
        </p>
        <IbanForm formId={formId} onRequest={send} />
        <p className="info-banner">
          <Info aria-hidden="true" className="size-4.5 shrink-0 text-info" />
          We’ll review this request, usually within one working day. You’ll get an email when the account is ready.
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" form={formId} variant="primary" loading={request.isPending}>
            {request.isPending ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
