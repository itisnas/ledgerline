import { BookUser, CreditCard, IdCard, type LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { IdentityDocument } from '@/contract'
import { useBoundField } from '@/web/components/form-context'
import { RadioCard, RadioCards } from '@/web/components/radio-cards'
import { IDENTITY_DOCUMENT_LABEL } from '@/web/lib/answer-labels'

/** Each document's card (canvas OnbS5Identity). */
const DOCUMENTS: Record<IdentityDocument, { description: string; icon: LucideIcon }> = {
  passport: { description: 'Photo page only', icon: BookUser },
  driving_licence: { description: 'Front and back, UK or EU', icon: CreditCard },
  national_id_card: { description: 'Front and back', icon: IdCard },
}

/** "1. Your ID document": which one you'll upload. */
export function DocumentChoice() {
  const { value, onChange } = useBoundField<IdentityDocument | undefined>()
  const headingId = useId()

  return (
    <div className="flex flex-col gap-2.5">
      <h2 id={headingId} className="text-section font-semibold">
        1. Your ID document
      </h2>
      <RadioCards
        aria-labelledby={headingId}
        className="grid-cols-3"
        value={value ?? ''}
        onValueChange={(chosen) => onChange(IdentityDocument.parse(chosen))}
      >
        {IdentityDocument.options.map((document) => (
          <RadioCard
            key={document}
            value={document}
            title={IDENTITY_DOCUMENT_LABEL[document]}
            {...DOCUMENTS[document]}
          />
        ))}
      </RadioCards>
    </div>
  )
}
