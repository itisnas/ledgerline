/** What the row says: why a file was refused, and the line read to screen readers. */
type RowNotice = { refused: string | undefined; announcement: string }

type RowEvent =
  | { type: 'refused'; name: string; problem: string }
  | { type: 'started'; name: string }
  | { type: 'uploaded'; name: string }
  | { type: 'cancelled' }
  | { type: 'removed'; name: string }

export const QUIET: RowNotice = { refused: undefined, announcement: '' }

/** Choosing a file sets both parts at once, so they are one state. */
export function noticeAfter(notice: RowNotice, event: RowEvent): RowNotice {
  switch (event.type) {
    case 'refused':
      return { refused: event.problem, announcement: `${event.name} can’t be uploaded. ${event.problem}.` }
    case 'started':
      return { refused: undefined, announcement: `Uploading ${event.name}` }
    case 'uploaded':
      return { ...notice, announcement: `${event.name} uploaded` }
    case 'cancelled':
      return { ...notice, announcement: 'Upload cancelled' }
    case 'removed':
      return { ...notice, announcement: `${event.name} removed` }
  }
}
