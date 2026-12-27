import { CalendarDays } from 'lucide-react'
import { IsoDate } from '@/contract'
import { ACTIVE_FILTER } from '@/web/components/active-filter'
import { Button } from '@/web/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/web/components/popover'
import { useRefusal } from '@/web/components/refusal'
import { TextField } from '@/web/components/text-field'
import { formatDate } from '@/web/lib/format'
import { cn } from '@/web/lib/utils'

type Range = { from?: string; to?: string }

/** The range as its button says it: both ends, one, or none. */
function rangeLabel({ from, to }: Range) {
  if (from && to) return `Dates: ${formatDate(from)} – ${formatDate(to)}`
  if (from) return `Dates: from ${formatDate(from)}`
  if (to) return `Dates: to ${formatDate(to)}`

  return 'Any date'
}

/** An emptied or half-typed date is no date. */
const dayIn = (typed: string) => IsoDate.safeParse(typed).data

interface DateRangeProps extends Range {
  onChange: (change: Range) => void
}

/** A filter on the first and last day, either of which may be left open. */
export function DateRange({ from, to, onChange }: DateRangeProps) {
  const refused = useRefusal()
  const label = (
    <>
      <CalendarDays aria-hidden="true" className="size-3.5 text-ink-muted" />
      {rangeLabel({ from, to })}
    </>
  )

  // Under a Can that says no, the same button with nothing behind it.
  if (refused) return <Button variant="secondary">{label}</Button>

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="secondary" className={cn((from || to) && ACTIVE_FILTER)} />}>
        {label}
      </PopoverTrigger>
      <PopoverContent align="start" aria-label="Dates" className="grid w-80 grid-cols-2 gap-3 p-3">
        {/* Uncontrolled, so a change to the address can't disturb a date half typed. */}
        <TextField
          label="From"
          type="date"
          defaultValue={from}
          max={to}
          onChange={(event) => onChange({ from: dayIn(event.target.value) })}
        />
        <TextField
          label="To"
          type="date"
          defaultValue={to}
          min={from}
          onChange={(event) => onChange({ to: dayIn(event.target.value) })}
        />
      </PopoverContent>
    </Popover>
  )
}
