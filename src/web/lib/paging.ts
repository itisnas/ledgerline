import { pageShown } from '@/domain/paging'

/** How many of them the page shows, e.g. 1 on page 2 of 26. */
export const countOnPage = (asked: number | undefined, total: number, size: number) =>
  Math.min(total - (pageShown(asked, total, size) - 1) * size, size)

/** Which of them the page shows, e.g. "17–30 of 30". */
export function rangeOf(page: number, total: number, size: number) {
  const first = (page - 1) * size + 1

  return `${first}–${Math.min(page * size, total)} of ${total}`
}
