// en-CA writes dates as YYYY-MM-DD, which sort as text.
const ukDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' })

/** A moment's date in the UK, e.g. "2026-12-15". */
export const ukDay = (at: Date) => ukDate.format(at)

/** The UK day so many days before a moment's. Counted on the calendar: a day the clocks change isn't 24 hours. */
export function ukDayBefore(at: Date, days: number) {
  const day = new Date(ukDay(at))
  day.setUTCDate(day.getUTCDate() - days)

  return day.toISOString().slice(0, 10)
}
