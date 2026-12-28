/** Which of them the page shows, e.g. "17–30 of 30". */
export function rangeOf(page: number, total: number, size: number) {
  const first = (page - 1) * size + 1

  return `${first}–${Math.min(page * size, total)} of ${total}`
}
