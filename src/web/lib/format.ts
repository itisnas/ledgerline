const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** 24-hour clock time, e.g. "14:32". */
export function formatTime(ms: number) {
  return timeFormat.format(ms)
}

// The bank's dates are UK dates (spec: dates), whatever the viewer's timezone.
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
  timeZone: 'Europe/London',
})

/** Short date, e.g. "14/12/26" (spec: dates). */
export function formatDate(iso: string) {
  return dateFormat.format(new Date(iso))
}

const fullDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Europe/London',
})

/** A date with its full year, e.g. "03/03/2021", as the canvas writes a company's incorporation. */
export function formatFullDate(iso: string) {
  return fullDateFormat.format(new Date(iso))
}

const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'Europe/London' })

/** A month written out, e.g. "November 2026" from "2026-11". */
export function formatMonth(month: string) {
  return monthFormat.format(new Date(month))
}

const weekdayFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'Europe/London' })
const longDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/London',
})

/** The day written out, e.g. "Tuesday 15 December 2026", as the console's overview heads its page. */
export function formatLongDate(when: Date) {
  return `${weekdayFormat.format(when)} ${longDateFormat.format(when)}`
}

const ukTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })

const dayMonthFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', timeZone: 'Europe/London' })

/** Day and month, for this year's events, e.g. "14/12" (canvas CmpBell). */
export function formatDayMonth(when: string) {
  return dayMonthFormat.format(new Date(when))
}

/** Day, month and UK time, for this year's events, e.g. "14/12 16:20" (canvas CmpBell). */
export function formatDayTime(when: string) {
  return `${formatDayMonth(when)} ${ukTime.format(new Date(when))}`
}

/** Date and UK time for a log's column, e.g. "14/12/26 09:42" (canvas CmpAudit). */
export function formatLogTime(when: string) {
  const date = new Date(when)

  return `${dateFormat.format(date)} ${ukTime.format(date)}`
}

/** Date and UK time, e.g. "14/12/26 at 08:22" (spec: dates). */
export function formatDateTime(when: string | number) {
  const date = new Date(when)

  return `${dateFormat.format(date)} at ${ukTime.format(date)}`
}

const isToday = (date: Date) => dateFormat.format(date) === dateFormat.format(new Date())

/** A date that says so when it is today, e.g. "14/12/26 (today)" (canvas Payments). */
export function formatDayOrToday(day: string) {
  const date = new Date(day)

  return isToday(date) ? `${formatDate(day)} (today)` : formatDate(day)
}

/** UK time on its own, e.g. "08:22", under its date (canvas Payments). */
export const formatUkTime = (when: string) => ukTime.format(new Date(when))

/** When something was saved: the UK time today ("14:20"), or the date and time before then. */
export function formatSavedAt(iso: string) {
  const date = new Date(iso)
  if (!isToday(date)) return formatDateTime(iso)

  return ukTime.format(date)
}

/** When something happened: "today at 14:31", or the date and time before today. */
export function formatDayAndTime(iso: string) {
  const date = new Date(iso)
  if (!isToday(date)) return formatDateTime(iso)

  return `today at ${ukTime.format(date)}`
}

export { plural } from '@/domain/names'

/** Up to two initials: "AM" from "Andrew Mensah". */
export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

const MB = 1024 * 1024

const megabytes = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 })

/** A file's size as the canvas writes it, e.g. "1.8 MB", or "47 KB" for one under a megabyte. */
export function formatFileSize(bytes: number) {
  if (bytes < MB) return `${Math.round(bytes / 1024)} KB`

  return `${megabytes.format(bytes / MB)} MB`
}

const listFormat = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** Items joined as a sentence would, e.g. "France, Germany and Japan". */
export function formatList(items: string[]) {
  return listFormat.format(items)
}

const choiceFormat = new Intl.ListFormat('en-GB', { type: 'disjunction' })

/** Items joined as a choice, e.g. "Priya Shah or Tom Ellis". */
export function formatChoice(items: string[]) {
  return choiceFormat.format(items)
}

const countryNames = new Intl.DisplayNames('en-GB', { type: 'region' })

/** Any country by its ISO code, e.g. "United Kingdom"; the ones the app onboards from are in the domain. */
export const countryName = (code: string) => countryNames.of(code)

const lowerFirst = (phrase: string) => phrase.charAt(0).toLowerCase() + phrase.slice(1)

/** The phrase starting a sentence: "Today at 14:31". */
export const upperFirst = (phrase: string) => phrase.charAt(0).toUpperCase() + phrase.slice(1)

/** Phrases joined into one sentence, each after the first lower-cased, e.g. "Director and signatory". */
export function sentenceList([first = '', ...rest]: string[]) {
  return formatList([first, ...rest.map(lowerFirst)])
}

/** Whether an account is written as an IBAN rather than by its number. */
export const isIban = (account: string) => /^[A-Z]{2}\d{2} /.test(account)

/**
 * The start and end of an IBAN, which is enough to tell accounts apart (canvas: "GB29 LDGR…7890 12"). Whole groups only:
 * a short last one has the one before it too.
 */
export function maskedIban(iban: string) {
  const groups = iban.split(' ')
  const lastIsWhole = groups[groups.length - 1].length === 4
  const end = groups.slice(lastIsWhole ? -1 : -2)

  return `${groups.slice(0, 2).join(' ')}…${end.join(' ')}`
}

/** "5 currencies", as an account card's chip and a bulk batch say it. */
export const currencyCount = (count: number) => `${count} ${count === 1 ? 'currency' : 'currencies'}`
