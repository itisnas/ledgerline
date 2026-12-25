import { describe, expect, it } from 'vitest'
import { shortId } from './short-ids'

describe('shortId', () => {
  it('makes a short id that names nothing, under its prefix, new each time', () => {
    // Act
    const ids = [shortId('acc'), shortId('acc')]

    // Assert
    expect(ids.every((id) => /^acc_[a-z0-9]{8}$/.test(id))).toBe(true)
    expect(ids[0]).not.toBe(ids[1])
  })
})
