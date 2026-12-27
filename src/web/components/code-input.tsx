import { REGEXP_ONLY_DIGITS } from 'input-otp'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/web/components/ui/input-otp'

const LENGTH = 6

/** One box, canvas board 0: 44px square, large digit; the active box gets FOCUS_RING's ring and border. */
const BOX =
  'size-11 rounded-lg border border-control bg-surface text-section font-semibold tabular-nums first:rounded-lg last:rounded-lg data-[active=true]:border-primary-text data-[active=true]:ring-0 data-[active=true]:outline-2 data-[active=true]:outline-offset-2 data-[active=true]:outline-solid data-[active=true]:outline-primary-text'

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
      maxLength={LENGTH}
      pattern={REGEXP_ONLY_DIGITS}
      pasteTransformer={digitsIn}
      disabled={disabled}
      onChange={onChange}
      onComplete={onComplete}
      containerClassName="has-disabled:opacity-45"
    >
      <InputOTPGroup className="gap-2">
        {Array.from({ length: LENGTH }, (_, index) => (
          <InputOTPSlot key={index} index={index} className={BOX} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
