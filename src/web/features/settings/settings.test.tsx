import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/test/a11y'
import { ThemeToggle } from '@/web/components/theme-toggle'
import { SettingsPage } from './settings'

/** The page, under the top bar's theme toggle. */
function setup() {
  const { container, unmount } = render(
    <>
      <ThemeToggle />
      <SettingsPage />
    </>,
  )

  return { user: userEvent.setup(), container, unmount }
}

describe('Settings › Preferences', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('Dark is remembered after a reload', async () => {
    // Arrange
    const { user, unmount } = setup()

    // Act
    await user.click(screen.getByRole('button', { name: 'Dark' }))
    unmount()
    setup()

    // Assert
    expect(screen.getByRole('button', { name: 'Dark', pressed: true })).toBeDefined()
  })

  it('follows the top bar’s toggle', async () => {
    // Arrange
    const { user } = setup()
    await user.click(screen.getByRole('button', { name: 'Light' }))

    // Act
    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Dark', pressed: true })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Light', pressed: false })).toBeDefined()
  })
})
