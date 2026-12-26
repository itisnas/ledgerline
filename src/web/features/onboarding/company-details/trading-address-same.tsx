import { useId } from 'react'
import { Checkbox } from '@/web/components/checkbox'
import { useBoundField } from '@/web/components/form-context'

/** Whether it trades from its registered address: yes until said otherwise. */
export function TradingAddressSame() {
  const { value = true, onChange } = useBoundField<boolean | undefined>()
  const labelId = useId()

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-table font-medium">
        Trading address
      </span>
      <label className="flex h-8 items-center gap-2 text-table">
        <Checkbox checked={value} onCheckedChange={onChange} aria-describedby={labelId} />
        Same as registered address
      </label>
    </div>
  )
}
