import { ukDay } from '@/domain/uk-day'

export const DAY_MS = 24 * 60 * 60 * 1000

const isWeekday = (day: Date) => day.getUTCDay() !== 0 && day.getUTCDay() !== 6

const ukClock = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Europe/London',
})

/** A moment on the last working day whose `time` (UK, e.g. "08:00") has come by `now`. */
export function lastWorkingMorning(now: Date, time: string) {
  let day = new Date(now)
  if (ukClock.format(day) < time) day = new Date(day.getTime() - DAY_MS)

  while (!isWeekday(new Date(ukDay(day)))) day = new Date(day.getTime() - DAY_MS)

  return day
}

/** Weekdays from `iso`'s UK date up to `now`'s, not counting the first day. Bank holidays are ignored. */
export function workingDaysSince(iso: string, now = new Date()) {
  let count = 0
  const day = new Date(ukDay(new Date(iso)))
  const today = ukDay(now)
  while (day.toISOString().slice(0, 10) < today) {
    day.setTime(day.getTime() + DAY_MS)
    if (isWeekday(day)) count++
  }

  return count
}

/** Calendar days from `isoDate`'s UK date to `now`'s, e.g. 7 from "2026-12-15" to any time on 22 December. */
export function daysBetween(isoDate: string, now = new Date()) {
  return Math.round((Date.parse(ukDay(now)) - Date.parse(ukDay(new Date(isoDate)))) / DAY_MS)
}
