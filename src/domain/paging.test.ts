import { describe, expect, it } from 'vitest'
import { pageOf } from './paging'

describe('pageOf', () => {
  const letters = ['a', 'b', 'c', 'd', 'e']

  it.each([
    ['the first page', 1, ['a', 'b'], 1],
    ['a last page that isn’t full', 3, ['e'], 3],
    ['the last page for one past the end, as an old link may ask', 9, ['e'], 3],
  ])('gives %s, and says which it is', (_, page, items, given) => {
    // Act
    const answer = pageOf(letters, { page, pageSize: 2 })

    // Assert
    expect(answer).toEqual({ items, page: given, pageSize: 2, total: 5 })
  })

  it('gives an empty first page of nothing', () => {
    // Act
    const answer = pageOf([], { page: 4, pageSize: 2 })

    // Assert
    expect(answer).toEqual({ items: [], page: 1, pageSize: 2, total: 0 })
  })
})
