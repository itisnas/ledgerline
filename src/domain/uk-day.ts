// en-CA writes dates as YYYY-MM-DD, which sort as text.
const ukDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' })

/** A moment's date in the UK, e.g. "2026-12-15". */
export const ukDay = (at: Date) => ukDate.format(at)
