import { useId } from 'react'
import { z } from 'zod'
import { HIT_VERDICT, HitVerdict, ResolveHitRequest } from '@/contract'
import { HIT_VERDICT_LABEL } from '@/domain/compliance/labels'
import { FieldError } from '@/web/components/field'
import { useAppForm, VALIDATE_AFTER_SUBMIT } from '@/web/components/form'
import { useBoundField } from '@/web/components/form-context'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'

function VerdictField() {
  const { value, onChange, error } = useBoundField<HitVerdict | undefined>()
  const id = useId()

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-1.5 text-table font-medium">Resolve this hit</legend>
      <RadioCards
        value={value ?? null}
        onValueChange={(verdict) => onChange(HitVerdict.parse(verdict))}
        aria-invalid={error ? true : undefined}
        className="grid-cols-1 gap-2"
      >
        <RadioCard
          value={HIT_VERDICT.false_positive}
          title={HIT_VERDICT_LABEL.false_positive}
          description="A different person. The hit closes."
        />
        <RadioCard
          value={HIT_VERDICT.true_match}
          title={HIT_VERDICT_LABEL.true_match}
          description="Raises the risk. On a sanctions list, blocks approval."
        />
      </RadioCards>
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </fieldset>
  )
}

/** Nothing is chosen at first; submitting holds the answers to the API's own rule, and says so in its words. */
const ResolveDraft = z.object({ verdict: HitVerdict.optional(), note: z.string() })
type ResolveDraft = z.infer<typeof ResolveDraft>

const ResolveFields = ResolveDraft.pipe(ResolveHitRequest)

const NOTHING_YET: ResolveDraft = { verdict: undefined, note: '' }

interface ResolveFormProps {
  formId: string
  onResolve: (resolution: ResolveHitRequest) => void
}

/** False positive or true match, and why (canvas CmpScreening), held to the API's own rule. */
export function ResolveForm({ formId, onResolve }: ResolveFormProps) {
  const form = useAppForm({
    defaultValues: NOTHING_YET,
    validationLogic: VALIDATE_AFTER_SUBMIT,
    validators: { onDynamic: ResolveFields },
    onSubmit: ({ value }) => onResolve(ResolveFields.parse(value)),
  })

  return (
    <form.AppForm>
      <form.Form id={formId} className="flex flex-col gap-3">
        <form.AppField name="verdict">{() => <VerdictField />}</form.AppField>
        <form.AppField name="note">
          {(field) => <field.TextareaField label="Note" needed="required" className="min-h-16" />}
        </form.AppField>
      </form.Form>
    </form.AppForm>
  )
}
