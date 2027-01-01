import { describe, expect, it } from 'vitest'
import type { MonthlyVolume } from '@/contract'
import { volumeInPounds } from './answer-labels'

describe('volumeInPounds', () => {
  it.each<[MonthlyVolume, string]>([
    ['under_100k', 'Under £100k'],
    ['100k_to_500k', '£100k–500k'],
    ['over_10m', 'Over £10m'],
  ])('words %s with its sign on the first amount: %s', (volume, words) => {
    // Act, Assert
    expect(volumeInPounds(volume)).toBe(words)
  })
})
