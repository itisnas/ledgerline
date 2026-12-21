const timeFormat = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

/** 24-hour clock time, e.g. "14:32". */
export function formatTime(ms: number) {
  return timeFormat.format(ms)
}
