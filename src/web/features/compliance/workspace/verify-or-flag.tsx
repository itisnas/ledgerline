import { Check, Flag } from 'lucide-react'
import { useId } from 'react'
import { FieldCheck, type SectionName } from '@/contract'
import { Button } from '@/web/components/button'
import { describedBy } from '@/web/components/described-by'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/web/components/field'
import { useBoundField } from '@/web/components/form-context'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { Popover, PopoverContent, PopoverTrigger } from '@/web/components/popover'
import { Textarea } from '@/web/components/textarea'
import { useToggle } from '@/web/lib/use-toggle'
import type { FieldRow } from './field-rows'

const HELP = 'They see these words exactly, in their application.'

function MessageField() {
  const { value, onChange, error } = useBoundField<string>()
  const id = useId()

  return (
    <Field>
      <FieldLabel htmlFor={id}>Message to the client</FieldLabel>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, HELP, error)}
      />
      <FieldDescription id={`${id}-help`}>{HELP}</FieldDescription>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  )
}

type FlagFormProps = { label: string; flag: FieldCheck; onFlag: (flag: FieldCheck) => void; onCancel: () => void }

/** What the client is asked to do about the field (canvas CmpFlag), held to the API's own rule for a flag. */
function FlagMessage({ label, flag, onFlag, onCancel }: FlagFormProps) {
  const form = useAppForm({
    defaultValues: flag,
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: FieldCheck },
    onSubmit: ({ value }) => onFlag({ ...value, message: value.message?.trim() }),
  })

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-2.5">
        <span className="text-card-title font-semibold">Flag {label}</span>
        <form.AppField name="message">{() => <MessageField />}</form.AppField>
        <div className="flex justify-end gap-2">
          <Button variant="tertiary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" size="sm">
            Flag
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

type VerifyOrFlagProps = {
  section: SectionName
  row: FieldRow
  check: FieldCheck | undefined
  /** Unclaimed, or someone else's: the reviewer reads the case but can't check it. */
  locked: boolean
  onCheck: (check: FieldCheck) => void
}

/**
 * Verify or Flag, as the design system's segmented control: the chosen one is raised, its icon in its tone (canvas
 * `.chk`).
 */
export function VerifyOrFlag({ section, row, check, locked, onCheck }: VerifyOrFlagProps) {
  const [flagging, flag] = useToggle()
  const verdict = check?.verdict

  const verify = () => onCheck({ section, field: row.field, verdict: 'Verified' })
  const flagWith = (flagged: FieldCheck) => {
    onCheck(flagged)
    flag.off()
  }

  return (
    <div role="group" aria-label={`Check ${row.label}`} className="check-track">
      <button
        type="button"
        aria-pressed={verdict === 'Verified'}
        aria-disabled={locked || undefined}
        onClick={locked ? undefined : verify}
        className="check-option check-verify"
      >
        <Check aria-hidden="true" className="size-3.5" />
        Verify
      </button>
      <Popover open={flagging} onOpenChange={locked ? undefined : flag.set}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-pressed={verdict === 'Flagged'}
              aria-disabled={locked || undefined}
              className="check-option check-flag"
            />
          }
        >
          <Flag aria-hidden="true" className="size-3.5" />
          Flag
        </PopoverTrigger>
        <PopoverContent align="end" aria-label={`Flag ${row.label}`} className="w-95 p-3.5">
          <FlagMessage
            label={row.label}
            flag={{ section, field: row.field, verdict: 'Flagged', message: check?.message ?? '' }}
            onFlag={flagWith}
            onCancel={flag.off}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
