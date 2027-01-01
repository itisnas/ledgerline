import { Info } from 'lucide-react'
import { z } from 'zod'
import { Currency, RequestSubAccount as SubAccountAsked, SubAccountPurpose, type Entity } from '@/contract'
import { SUB_ACCOUNT_PURPOSE_LABEL } from '@/web/lib/banking-labels'
import { Button } from '@/web/components/button'
import { DialogClose } from '@/web/components/dialog'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useStore } from '@/web/components/form-context'
import type { SubAccountUnder } from './api'
import { ChoiceField, DefaultCurrencyField } from './choice-field'

const PURPOSE_ITEMS = SubAccountPurpose.options.map((purpose) => ({
  value: purpose,
  label: SUB_ACCOUNT_PURPOSE_LABEL[purpose],
}))
const PURPOSE_HELP = `${new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(Object.values(SUB_ACCOUNT_PURPOSE_LABEL))}.`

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

export function SubAccountForm({ parents, sending, onRequest }: SubAccountFormProps) {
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
