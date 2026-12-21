import { Segmented } from '@/components/segmented'
import { setDirection, useDirectionPreference, type Direction } from '@/lib/preferences'

const LONG_LABELS: { value: Direction; label: string }[] = [
  { value: 'ltr', label: 'Left to right' },
  { value: 'rtl', label: 'Right to left' },
]

const SHORT_LABELS: { value: Direction; label: string }[] = [
  { value: 'ltr', label: 'LTR' },
  { value: 'rtl', label: 'RTL' },
]

/** Left to right · Right to left. `short` gives the LTR · RTL labels Demo controls uses. */
export function DirectionSwitch({ short = false }: { short?: boolean }) {
  return (
    <Segmented
      label="Text direction"
      value={useDirectionPreference()}
      options={short ? SHORT_LABELS : LONG_LABELS}
      onChange={setDirection}
    />
  )
}
