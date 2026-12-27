import { Info, Plus } from 'lucide-react'
import { z } from 'zod'
import { Currency, RequestSubAccount as SubAccountAsked, SubAccountPurpose, type Entity } from '@/contract'
import { Button } from '@/web/components/button'
import type { Look } from '@/web/components/button-variants'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useStore } from '@/web/components/form-context'
import { toast } from '@/web/lib/toast'
import { useToggle } from '@/web/lib/use-toggle'
import { useRequestSubAccount, type SubAccountUnder } from './api'
import { ChoiceField, DefaultCurrencyField } from './choice-field'

const PURPOSE_ITEMS = SubAccountPurpose.options.map((purpose) => ({ value: purpose, label: purpose }))
const PURPOSE_HELP = `${new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(SubAccountPurpose.options)}.`

/** No purpose is chosen at first, nor a parent among several; submitting holds the answers to the API's own rule. */
const SubAccountDraft = z.object({
  parentId: z.string().optional(),
  name: z.string(),
  purpose: SubAccountPurpose.optional(),
  currency: Currency,
})
type SubAccountDraft = z.infer<typeof SubAccountDraft>

const SubAccountFields = SubAccountDraft.pipe(
  SubAccountAsked.extend({ parentId: z.string({ error: 'Choose the parent entity' }) }),
)

const blankDraft = (parents: Entity[]): SubAccountDraft => ({
  parentId: parents.length === 1 ? parents[0].id : undefined,
  name: '',
  purpose: undefined,
  currency: 'GBP',
})

interface SubAccountFormProps {
  parents: Entity[]
  sending: boolean
  onRequest: (request: SubAccountUnder) => void
}

function SubAccountForm({ parents, sending, onRequest }: SubAccountFormProps) {
  const form = useAppForm({
    defaultValues: blankDraft(parents),
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: SubAccountFields },
    onSubmit: ({ value }) => {
      const { parentId, ...asked } = SubAccountFields.parse(value)
      onRequest({ parentId, asked })
    },
  })

  const parentId = useStore(form.store, (state) => state.values.parentId)
  const parent = parents.find((entity) => entity.id === parentId)

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-3.5">
        <form.AppField name="parentId">
          {() => (
            <ChoiceField
              label="Parent entity"
              items={parents.map((entity) => ({ value: entity.id, label: entity.name }))}
              help="Only live entities where you’re an Administrator."
            />
          )}
        </form.AppField>
        <form.AppField name="name">{(field) => <field.TextField label="Sub-account name" />}</form.AppField>
        <form.AppField name="purpose">
          {() => <ChoiceField label="Purpose" items={PURPOSE_ITEMS} help={PURPOSE_HELP} />}
        </form.AppField>
        <form.AppField name="currency">{() => <DefaultCurrencyField />}</form.AppField>
        <p className="info-banner">
          <Info aria-hidden="true" className="size-4.5 shrink-0 text-info" />
          {`Ledgerline will review this request, usually within one working day. It shows as Pending under ${parent?.name ?? 'its parent'} until then.`}
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" variant="primary" loading={sending}>
            {sending ? 'Sending…' : 'Send request'}
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

function RequestLabel() {
  return (
    <>
      <Plus aria-hidden="true" className="size-4" />
      New sub-account
    </>
  )
}

interface RequestSubAccountProps extends Pick<Look, 'variant' | 'size'> {
  parents: Entity[]
}

/**
 * "New sub-account" and its dialog: a parent, a name, a purpose and a currency, then a Pending row until compliance
 * decides (canvas GlobalDash). With no parent to offer, the same button, disabled; with one, it's already chosen.
 */
export function RequestSubAccount({ parents, variant, size }: RequestSubAccountProps) {
  const [open, dialog] = useToggle()
  const request = useRequestSubAccount()

  if (parents.length === 0) {
    return (
      <Button variant={variant} size={size} disabled>
        <RequestLabel />
      </Button>
    )
  }

  const send = (asked: SubAccountUnder) => {
    // The dialog takes a moment to fade out, when a second click would ask for another.
    if (!open) return

    request.mutate(asked, {
      onSuccess: (sent) => {
        dialog.off()
        toast.success(`${sent.name} requested`, {
          description: 'Compliance usually reviews it within one working day.',
        })
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <DialogTrigger render={<Button variant={variant} size={size} />}>
        <RequestLabel />
      </DialogTrigger>
      <DialogContent className="gap-3.5 overflow-y-auto p-5 sm:max-w-115">
        <DialogTitle className="pe-10">Request a sub-account</DialogTitle>
        <p className="text-table text-ink-muted">
          A child entity under one of your live entities, with its own accounts and IBANs. You can move money to it
          instantly.
        </p>
        <SubAccountForm parents={parents} sending={request.isPending} onRequest={send} />
      </DialogContent>
    </Dialog>
  )
}
