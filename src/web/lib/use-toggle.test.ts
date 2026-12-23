import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useToggle } from './use-toggle'

describe('useToggle', () => {
  it('starts off', () => {
    // Act
    const { result } = renderHook(() => useToggle())

    // Assert
    expect(result.current[0]).toBe(false)
  })

  it('starts on when told to', () => {
    // Act
    const { result } = renderHook(() => useToggle(true))

    // Assert
    expect(result.current[0]).toBe(true)
  })

  it('turns on', () => {
    // Arrange
    const { result } = renderHook(() => useToggle())

    // Act
    act(() => result.current[1].on())

    // Assert
    expect(result.current[0]).toBe(true)
  })

  it('turns off', () => {
    // Arrange
    const { result } = renderHook(() => useToggle(true))

    // Act
    act(() => result.current[1].off())

    // Assert
    expect(result.current[0]).toBe(false)
  })

  it('flips', () => {
    // Arrange
    const { result } = renderHook(() => useToggle())

    // Act
    act(() => result.current[1].toggle())

    // Assert
    expect(result.current[0]).toBe(true)
  })

  it('follows what a component reports, e.g. a dialog saying it opened', () => {
    // Arrange
    const { result } = renderHook(() => useToggle())

    // Act
    act(() => result.current[1].set(true))

    // Assert
    expect(result.current[0]).toBe(true)
  })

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
