import { Info, Plus } from 'lucide-react'
import { useId } from 'react'
import { toast } from '@/web/lib/toast'
import { z } from 'zod'
import { AccountPurpose, Currency, RequestVirtualIban } from '@/contract'
import { useRefusal } from '@/web/components/refusal'
import { Button } from '@/web/components/button'
import { describedBy } from '@/web/components/described-by'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { CurrencyFlag } from '@/web/components/money'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/web/components/select'
import { CURRENCY_NAMES } from '@/web/lib/money'
import { useToggle } from '@/web/lib/use-toggle'
import { useRequestIban } from './api'

const PURPOSE_ITEMS = AccountPurpose.options.map((purpose) => ({ value: purpose, label: purpose }))

function PurposeField() {
  const { name, value, onChange, error } = useBoundField<AccountPurpose | undefined>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>What it’s for</FieldLabel>
      <Select
        items={PURPOSE_ITEMS}
        value={value ?? null}
        onValueChange={(purpose) => purpose && onChange(AccountPurpose.parse(purpose))}
      >
        <SelectTrigger
          id={id}
          name={name}
          className="w-full"
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, undefined, error)}
        >
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {PURPOSE_ITEMS.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </Field>
  )
}

const CURRENCY_HELP = `You can hold any of ${Currency.options.length} currencies in it.`

function named(currency: Currency) {
  return (
    <span className="flex items-center gap-2">
      <CurrencyFlag currency={currency} />
      {`${currency} · ${CURRENCY_NAMES[currency]}`}
    </span>
  )
}

function CurrencyField() {
  const { value, onChange } = useBoundField<Currency>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>Default currency</FieldLabel>
      <Select value={value} onValueChange={(currency) => currency && onChange(Currency.parse(currency))}>
        <SelectTrigger id={id} className="w-full" aria-describedby={describedBy(id, CURRENCY_HELP, undefined)}>
          <SelectValue>{(currency: Currency) => named(currency)}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {Currency.options.map((currency) => (
            <SelectItem key={currency} value={currency}>
              {named(currency)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription id={`${id}-help`}>{CURRENCY_HELP}</FieldDescription>
    </Field>
  )
}

/** Nothing is chosen for its purpose at first; submitting holds the answers to the API's own rule. */
const IbanDraft = z.object({ name: z.string(), purpose: AccountPurpose.optional(), currency: Currency })
type IbanDraft = z.infer<typeof IbanDraft>

const IbanFields = IbanDraft.pipe(RequestVirtualIban)

const NOTHING_YET: IbanDraft = { name: '', purpose: undefined, currency: 'GBP' }

type IbanFormProps = { formId: string; onRequest: (asked: RequestVirtualIban) => void }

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
        <form.AppField name="purpose">{() => <PurposeField />}</form.AppField>
        <form.AppField name="currency">{() => <CurrencyField />}</form.AppField>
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
      <DialogContent className="w-110 gap-3.5 p-5">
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
