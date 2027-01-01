import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/web/components/ui/input-otp'
import { CODE_BOX, CODE_LENGTH } from './code-boxes'

/** Keeps only digits: a pasted "654 321" becomes "654321". */
function digitsIn(text: string) {
  return text.replace(/\D/g, '')
}

interface CodeInputProps {
  /** Names the code field for screen readers, e.g. "Verification code". */
  label: string
  /** Called on every change with the digits so far, in order. */
  onChange: (code: string) => void
  /** Called once all six digits are in. */
  onComplete: (code: string) => void
  disabled?: boolean
}

/** shadcn's InputOTP as the boards draw it: six separate 44px boxes with a large digit. Takes digits only. */
export function CodeInput({ label, onChange, onComplete, disabled }: CodeInputProps) {
  return (
    <InputOTP
      aria-label={label}
      maxLength={CODE_LENGTH}
      pattern={REGEXP_ONLY_DIGITS}
      pasteTransformer={digitsIn}
      disabled={disabled}
      onChange={onChange}
      onComplete={onComplete}
      containerClassName="has-disabled:opacity-45"
    >
      <InputOTPGroup className="gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <InputOTPSlot key={index} index={index} className={CODE_BOX} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
