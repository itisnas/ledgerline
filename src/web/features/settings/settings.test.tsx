import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/test/a11y'
import { ThemeToggle } from '@/web/components/theme-toggle'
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

  it('follows the top bar’s toggle', async () => {
    // Arrange
    render(
      <>
        <ThemeToggle />
        <SettingsPage />
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Light' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Dark', pressed: true })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Light', pressed: false })).toBeDefined()
  })
})
