import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/test/a11y'
import { SettingsPage } from './settings'

describe('Settings › Preferences', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
    document.documentElement.dir = 'ltr'
  })

  it('has no accessibility violations', async () => {
    // Act
    const { container } = render(<SettingsPage />)

    // Assert
    await expectNoAxeViolations(container)
  })

  it('Dark switches the theme', async () => {
    // Arrange
    render(<SettingsPage />)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Dark' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Dark', pressed: true })).toBeDefined()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })

  it('Right to left mirrors the page', async () => {
    // Arrange
    render(<SettingsPage />)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Right to left' }))

    // Assert
    expect(await screen.findByRole('button', { name: 'Right to left', pressed: true })).toBeDefined()
    expect(document.documentElement.dir).toBe('rtl')
  })
})
