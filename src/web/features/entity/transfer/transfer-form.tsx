import { useNavigate } from '@tanstack/react-router'
import { Clock } from 'lucide-react'
import { useRef } from 'react'
import { REFERENCE_MAX } from '@/contract'
import { amountIn, sentLine } from '@/domain/banking/transfers'
import { Button } from '@/web/components/button'
import { DialogClose } from '@/web/components/dialog'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { errorsByField, useStore } from '@/web/components/form-context'
import { balanceIn, byId, moneyText, readDraft, useFamily, type ReadyTransfer } from './transfer-draft'
import { AmountField, CurrencyField, FromField, ToField } from './transfer-fields'
import { useTransfers } from './transfers'

/** Sends a transfer, once, then shows it on the sending account's page. */
function useSend(openedOn: string | undefined, onSent: () => void) {
  const transfers = useTransfers()
  const navigate = useNavigate()
  const sentRef = useRef(false)

  return ({ transfer, from, to }: ReadyTransfer) => {
    // The dialog takes a moment to fade out, when a second click would move the money again.
    if (sentRef.current) return

    const id = crypto.randomUUID()
    const line = sentLine(transfer, from, to, { id, at: new Date().toISOString() })

    sentRef.current = true
    void transfers.insert({ id, asked: transfer, line })
    onSent()

    // The sending account's page is where the transfer shows while it saves, and stays if it fails (user decision).
    if (from.account.id === openedOn) return

    void navigate({
      to: '/entities/$entityId/accounts/$accountId',
      params: { entityId: from.entity.id, accountId: from.account.id },
    })
  }
}

interface TransferFormProps {
  entityId: string
  /** The account the dialog was opened on, if it was. */
  accountId?: string
  onSent: () => void
}

export function TransferForm({ entityId, accountId, onSent }: TransferFormProps) {
  const family = useFamily(entityId)
  const send = useSend(accountId, onSent)
  const choices = [...family.own, ...family.related]
  const first = byId(family.own, accountId) ?? family.own[0]

  const form = useAppForm({
    defaultValues: {
      fromAccountId: first.account.id,
      toAccountId: '',
      currency: first.account.currency,
      amount: '',
      reference: '',
    },
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ({ value }) => errorsByField(readDraft(value, choices).problems) },
    onSubmit: ({ value }) => {
      const { ready } = readDraft(value, choices)
      if (!ready) throw new Error('A transfer that failed its checks was submitted')

      send(ready)
    },
  })

  const { fromAccountId, currency, amount, reference } = useStore(form.store, (state) => state.values)
  const from = byId(family.own, fromAccountId) ?? first
  const sending = amountIn(amount, currency)

  /** What the new sender can't do is dropped: a currency it doesn't hold, and itself as the receiver. */
  const onSenderChange = ({ value: senderId }: { value: string }) => {
    const sender = byId(family.own, senderId)
    if (sender && !sender.account.balances.some((balance) => balance.currency === currency)) {
      form.setFieldValue('currency', sender.account.currency)
    }
    if (form.getFieldValue('toAccountId') === senderId) form.setFieldValue('toAccountId', '')
  }

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-3.5">
        <form.AppField name="fromAccountId" listeners={{ onChange: onSenderChange }}>
          {() => <FromField own={family.own} currency={currency} />}
        </form.AppField>
        <form.AppField name="toAccountId">
          {() => <ToField family={family} fromAccountId={fromAccountId} />}
        </form.AppField>
        <div className="grid grid-cols-2 items-start gap-4">
          <form.AppField name="currency">
            {() => <CurrencyField held={from.account.balances.map((balance) => balance.currency)} />}
          </form.AppField>
          <form.AppField name="amount">
            {() => <AmountField currency={currency} available={balanceIn(from.account, currency)} />}
          </form.AppField>
        </div>
        <form.AppField name="reference">
          {(field) => (
            <field.TextField
              label="Reference"
              help={`Only your team sees this. ${reference.trim().length} of ${REFERENCE_MAX} characters.`}
            />
          )}
        </form.AppField>
        <p className="info-banner">
          <Clock aria-hidden="true" className="size-4.5 shrink-0 text-info" />
          Transfers between your accounts are instant and free.
        </p>
        <div className="mt-1 flex justify-end gap-2">
          <DialogClose render={<Button variant="secondary" />}>Cancel</DialogClose>
          <Button type="submit" variant="primary">
            {sending ? `Transfer ${moneyText(sending, currency)}` : 'Transfer'}
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}
