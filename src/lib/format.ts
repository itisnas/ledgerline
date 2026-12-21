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
