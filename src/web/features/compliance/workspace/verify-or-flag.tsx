import { Check, Flag } from 'lucide-react'
import { CHECK_VERDICT, FieldCheck, type SectionName } from '@/contract'
import { Button } from '@/web/components/button'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/web/components/popover'
import type { FieldRow } from './field-rows'

const HELP = 'They see these words exactly, in their application.'

interface FlagFormProps {
  label: string
  flag: FieldCheck
  onFlag: (flag: FieldCheck) => void
}

/** What the client is asked to do about the field (canvas CmpFlag), held to the API's own rule for a flag. */
function FlagMessage({ label, flag, onFlag }: FlagFormProps) {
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
        <form.AppField name="message">
          {(field) => <field.TextareaField label="Message to the client" help={HELP} />}
        </form.AppField>
        <div className="flex justify-end gap-2">
          <PopoverClose render={<Button variant="tertiary" size="sm" />}>Cancel</PopoverClose>
          <Button type="submit" size="sm">
            Flag
          </Button>
        </div>
      </form.Form>
    </form.AppForm>
  )
}

interface VerifyOrFlagProps {
  section: SectionName
  row: FieldRow
  check: FieldCheck | undefined
  /** Unclaimed, or someone else's: the reviewer reads the case but can't check it. */
  locked: boolean
  onCheck: (check: FieldCheck) => void
  /** Whether its flag is open: the page holds it, so the evidence sheet can open it too. */
  flagging: boolean
  onFlaggingChange: (open: boolean) => void
}

/**
 * Verify or Flag, as the design system's segmented control: the chosen one is raised, its icon in its tone (canvas
 * `.chk`).
 */
export function VerifyOrFlag({ section, row, check, locked, onCheck, flagging, onFlaggingChange }: VerifyOrFlagProps) {
  const verdict = check?.verdict

  const verify = () => onCheck({ section, field: row.field, verdict: CHECK_VERDICT.verified })
  const stopFlagging = () => onFlaggingChange(false)
  const flagWith = (flagged: FieldCheck) => {
    onCheck(flagged)
    stopFlagging()
  }

  return (
    <div role="group" aria-label={`Check ${row.label}`} className="check-track">
      <button
        type="button"
        aria-pressed={verdict === CHECK_VERDICT.verified}
        aria-disabled={locked || undefined}
        onClick={locked ? undefined : verify}
        className="check-option check-verify"
      >
        <Check aria-hidden="true" className="size-3.5" />
        Verify
      </button>
      {/* It covers the rows below: focus stays in it until it is sent or cancelled. */}
      <Popover modal="trap-focus" open={flagging} onOpenChange={locked ? undefined : onFlaggingChange}>
        <PopoverTrigger
          render={
            <button
              type="button"
              aria-pressed={verdict === CHECK_VERDICT.flagged}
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
            flag={{ section, field: row.field, verdict: CHECK_VERDICT.flagged, message: check?.message ?? '' }}
            onFlag={flagWith}
          />
        </PopoverContent>
      </Popover>
    </div>
  )
}
