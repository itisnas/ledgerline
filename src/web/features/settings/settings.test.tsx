import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/test/a11y'
import { SettingsPage } from './settings'

describe('Settings › Preferences', () => {
  // A fresh browser for each test.
  beforeEach(() => localStorage.clear())

  it('has no accessibility violations', async () => {
    // Act
    const { container } = render(<SettingsPage />)

    // Assert
    await expectNoAxeViolations(container)
  })

  it('Dark is remembered after a reload', async () => {
    // Arrange
    const { unmount } = render(<SettingsPage />)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))
    unmount()
    render(<SettingsPage />)

    // Assert
    expect(screen.getByRole('button', { name: 'Dark', pressed: true })).toBeDefined()
  })
})
