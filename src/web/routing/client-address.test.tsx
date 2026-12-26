import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME } from '@/server/seeds/entity-ids'
import { mainNav } from '@/test/landmarks'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'

startMockServer()

describe('as a client', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it.each([
    ['puts its filter in the address', '/', '/?filter=live'],
    ['takes its filter out of the address once pressed again', '/?filter=live', '/'],
  ])('a stat card %s', async (_, before, after) => {
    // Arrange
    const { address } = startApp(before)
    await screen.findByRole('table', { name: 'Your entities' })

    // Act
    await userEvent.click(screen.getByRole('button', { name: /^Live entities/ }))

    // Assert
    expect(address()).toBe(after)
  })

  it.each([
    ['?details=local', 'Local (UK)'],
    ['', 'International'],
    ['?details=typo', 'International'],
  ])('an account at “%s” opens its details on %s', async (search, tab) => {
    // Act
    startApp(`/entities/${ACME}/accounts/${VENDORS}${search}`)

    // Assert
    expect(await screen.findByRole('tab', { name: tab, selected: true })).toBeTruthy()
  })

  it('opens the dashboard on the filter its address holds, still marked in the sidebar', async () => {
    // Act
    startApp('/?filter=action-required')

    // Assert
    await screen.findByRole('table', { name: 'Your entities' })
    expect(screen.getByRole('button', { name: /^Action required/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Showing 1 of 13 entities')).toBeTruthy()
    expect((await mainNav()).getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBe('page')
  })

  it('a filter the dashboard doesn’t have is dropped', async () => {
    // Act
    startApp('/?filter=typo')

    // Assert
    await screen.findByRole('table', { name: 'Your entities' })
    expect(screen.queryAllByRole('button', { pressed: true })).toEqual([])
  })

  // The router reads bare digits as a number.
  it.each(['contr', '789134'])('opens Accounts on the search its address holds: %s', async (typed) => {
    // Act
    startApp(`/entities/${ACME}/accounts?q=${typed}`)

    // Assert
    expect(await screen.findByRole('article', { name: 'Contractors' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search accounts or IBANs' }).value).toBe(typed)
    expect(screen.queryByRole('article', { name: 'Vendors' })).toBeNull()
  })

  it('typing in Accounts puts the search in the address', async () => {
    // Arrange
    const { address } = startApp(`/entities/${ACME}/accounts`)
    const search = await screen.findByRole('searchbox', { name: 'Search accounts or IBANs' })

    // Act
    await userEvent.type(search, 'client')

    // Assert
    expect(address()).toBe(`/entities/${ACME}/accounts?q=client`)
  })

  it('clearing the Accounts search takes it out of the address', async () => {
    // Arrange
    const { address } = startApp(`/entities/${ACME}/accounts?q=client`)
    const search = await screen.findByRole('searchbox', { name: 'Search accounts or IBANs' })

    // Act
    await userEvent.clear(search)

    // Assert
    expect(address()).toBe(`/entities/${ACME}/accounts`)
  })

  it('a letter added inside the Accounts search leaves the caret after it', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts?q=contrators`)
    const search = await screen.findByRole<HTMLInputElement>('searchbox', { name: 'Search accounts or IBANs' })

    // Act
    await userEvent.type(search, 'c', { initialSelectionStart: 6, initialSelectionEnd: 6 })

    // Assert
    expect(search.value).toBe('contractors')
    expect(search.selectionStart).toBe(7)
  })

  it('opening Accounts again from the sidebar clears the search', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts?q=contr`)
    await screen.findByRole('article', { name: 'Contractors' })

    // Act
    await userEvent.click((await mainNav()).getByRole('link', { name: 'Accounts' }))

    // Assert
    expect(await screen.findByRole('article', { name: 'Vendors' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search accounts or IBANs' }).value).toBe('')
  })

  it('choosing a details tab puts it in the address', async () => {
    // Arrange
    const { address } = startApp(`/entities/${ACME}/accounts/${VENDORS}`)

    // Act
    await userEvent.click(await screen.findByRole('tab', { name: 'Local (UK)' }))

    // Assert
    expect(await screen.findByRole('tab', { name: 'Local (UK)', selected: true })).toBeTruthy()
    expect(address()).toBe(`/entities/${ACME}/accounts/${VENDORS}?details=local`)
  })
})
