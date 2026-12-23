export const DAY_MS = 24 * 60 * 60 * 1000
// en-CA writes dates as YYYY-MM-DD, which sort as text.
const ukDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' })

const isWeekday = (day: Date) => day.getUTCDay() !== 0 && day.getUTCDay() !== 6

/** Weekdays from `iso`'s UK date up to `now`'s, not counting the first day. Bank holidays are ignored. */
export function workingDaysSince(iso: string, now = new Date()) {
  let count = 0
  const day = new Date(ukDate.format(new Date(iso)))
  const today = ukDate.format(now)
  while (day.toISOString().slice(0, 10) < today) {
    day.setTime(day.getTime() + DAY_MS)
    if (isWeekday(day)) count++
  }

  return count
}

/** Calendar days from `isoDate`'s UK date to `now`'s, e.g. 7 from "2026-12-15" to any time on 22 December. */
export function daysBetween(isoDate: string, now = new Date()) {
  return Math.round((Date.parse(ukDate.format(now)) - Date.parse(ukDate.format(new Date(isoDate)))) / DAY_MS)
}
