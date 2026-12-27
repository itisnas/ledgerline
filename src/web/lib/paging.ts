export const pagesOf = (total: number, size: number) => Math.max(1, Math.ceil(total / size))

/** The page to show, from 1: an old link's page past the end, or one a narrower filter left behind, shows the last. */
export const pageOf = (asked: number | undefined, total: number, size: number) =>
  Math.min(asked ?? 1, pagesOf(total, size))

/** How many of them the page shows, e.g. 1 on page 2 of 26. */
export const countOnPage = (asked: number | undefined, total: number, size: number) =>
  Math.min(total - (pageOf(asked, total, size) - 1) * size, size)

/** Which of them the page shows, e.g. "17–30 of 30". */
export function rangeOf(page: number, total: number, size: number) {
  const first = (page - 1) * size + 1

  return `${first}–${Math.min(page * size, total)} of ${total}`
}
