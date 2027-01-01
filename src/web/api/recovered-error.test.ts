import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { ApiError } from './client'
import { onRecoveredError } from './recovered-error'

/** React's own error, with what was thrown as its cause. */
const recoveredFrom = (cause: Error) => new Error('React was able to recover', { cause })

function setup() {
  const report = vi.fn()
  vi.stubGlobal('reportError', report)
  onTestFinished(() => void vi.unstubAllGlobals())

  return { report }
}

describe('an error React recovered from', () => {
  it('isn’t reported when the API answered with it: its panel shows it, with a way to try again', () => {
    // Arrange
    const { report } = setup()

    // Act
    onRecoveredError(recoveredFrom(new ApiError(503, { code: 'unavailable', title: 'Down', status: 503 })))

    // Assert
    expect(report).not.toHaveBeenCalled()
  })

  it('is reported when it is anything else, which is a bug', () => {
    // Arrange
    const { report } = setup()
    const bug = recoveredFrom(new TypeError('x is undefined'))

    // Act
    onRecoveredError(bug)

    // Assert
    expect(report).toHaveBeenCalledExactlyOnceWith(bug)
  })
})
