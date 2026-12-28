import type { PageQuery } from '@/contract'

export const pagesOf = (total: number, size: number) => Math.max(1, Math.ceil(total / size))

/** The page to show, from 1: an old link's page past the end, or one a narrower filter left behind, shows the last. */
export const pageShown = (asked: number | undefined, total: number, size: number) =>
  Math.min(asked ?? 1, pagesOf(total, size))

/** One page of a list, and what it is a page of. */
export function pageOf<Item>(all: Item[], { page: asked, pageSize }: PageQuery) {
  const page = pageShown(asked, all.length, pageSize)

  return { items: all.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: all.length }
}
