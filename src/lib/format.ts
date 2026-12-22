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

const fullDateFormat = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/London' })

/** A date with its full year, e.g. "03/03/2021", as the canvas writes a company's incorporation. */
export function formatFullDate(iso: string) {
  return fullDateFormat.format(new Date(iso))
}

const ukTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })

/** Date and UK time, e.g. "14/12/26 at 08:22" (spec: dates). */
export function formatDateTime(when: string | number) {
  const date = new Date(when)
  return `${dateFormat.format(date)} at ${ukTime.format(date)}`
}

/** When something was saved: the UK time today ("14:20"), or the date and time before then. */
export function formatSavedAt(iso: string) {
  const date = new Date(iso)
  if (dateFormat.format(date) !== dateFormat.format(new Date())) return formatDateTime(iso)
  return ukTime.format(date)
}

/** A count and its word, e.g. "1 sub-account", "2 items". */
export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** The first word of a full name: "Sam" from "Sam Patel". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0]
}

/** Up to two initials: "AM" from "Andrew Mensah". */
export function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
