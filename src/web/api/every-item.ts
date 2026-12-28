import { MAX_PAGE_SIZE } from '@/contract'
import { pagesOf } from '@/domain/paging'

interface Page<Item> {
  items: Item[]
  total: number
}

type PageAsked = { page: number; pageSize: number }

/**
 * Every item of a list the API answers a page at a time, for an export. One made meanwhile moves another to the next
 * page, so each is kept once, by its id.
 */
export async function everyItem<Item extends { id: string }>(fetchPage: (asked: PageAsked) => Promise<Page<Item>>) {
  const found = new Map<string, Item>()
  let page = 1
  let pages = 1

  while (page <= pages) {
    const { items, total } = await fetchPage({ page, pageSize: MAX_PAGE_SIZE })
    for (const item of items) found.set(item.id, item)

    pages = pagesOf(total, MAX_PAGE_SIZE)
    page += 1
  }

  return [...found.values()]
}
