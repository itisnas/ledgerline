import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useToggle } from './use-toggle'

describe('useToggle', () => {
  it('keeps the same controls across renders, so they are safe as props and effect deps', () => {
    // Arrange
    const { result, rerender } = renderHook(() => useToggle())
    const before = result.current[1]

    // Act
    act(() => result.current[1].toggle())
    rerender()

    // Assert
    expect(result.current[1]).toBe(before)
  })
})
