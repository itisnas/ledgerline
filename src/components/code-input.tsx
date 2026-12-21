import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'

const LENGTH = 6
const EMPTY = Array<string>(LENGTH).fill('')

type CodeInputProps = {
  /** Names the group of boxes for screen readers, e.g. "Verification code". */
  label: string
  /** Called on every change with the digits so far, in order. */
  onChange: (code: string) => void
  /** Called once all six boxes hold a digit. */
  onComplete: (code: string) => void
  disabled?: boolean
}

/** Keeps only digits: a pasted "654 321" becomes "654321". */
function digitsIn(text: string) {
  return text.replace(/\D/g, '')
}

/** Six one-digit boxes. Typing moves to the next box, Backspace moves back, and a pasted code fills them all. */
export function CodeInput({ label, onChange, onComplete, disabled }: CodeInputProps) {
  const [digits, setDigits] = useState(EMPTY)
  const boxes = useRef<(HTMLInputElement | null)[]>([])

  function focusBox(index: number) {
    boxes.current[Math.min(Math.max(index, 0), LENGTH - 1)]?.focus()
  }

  function update(next: string[]) {
    setDigits(next)
    onChange(next.join(''))
  }

  /** Writes digits from `start` onwards, moves focus past them, and submits when every box is full. */
  function fill(start: number, typed: string) {
    const next = [...digits]
    typed.slice(0, LENGTH - start).split('').forEach((digit, i) => (next[start + i] = digit))
    update(next)
    focusBox(start + typed.length)
    if (next.every(Boolean)) onComplete(next.join(''))
  }

  /** Backspace clears this box, or, if it is already empty, the one before (and moves there). */
  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Backspace') return
    event.preventDefault()
    const target = digits[index] ? index : index - 1
    if (target < 0) return
    const next = [...digits]
    next[target] = ''
    update(next)
    focusBox(target)
  }

  function onPaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault()
    fill(index, digitsIn(event.clipboardData.getData('text')))
  }

  return (
    <div role="group" aria-label={label} className="flex gap-2">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(el) => {
            boxes.current[index] = el
          }}
          aria-label={`Digit ${index + 1} of ${LENGTH}`}
          className="input code-box"
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          value={digit}
          disabled={disabled}
          onChange={(event) => fill(index, digitsIn(event.target.value).slice(-1))}
          onKeyDown={(event) => onKeyDown(index, event)}
          onPaste={(event) => onPaste(index, event)}
        />
      ))}
    </div>
  )
}
