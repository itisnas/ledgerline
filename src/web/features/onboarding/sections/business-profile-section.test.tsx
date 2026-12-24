import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { BusinessProfileSection } from './business-profile-section'
import { MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(() => reset())

/** Mu Trading's Business profile, as seeded, or a new entity's when `fresh`. */
async function openSection({ fresh = false } = {}) {
  await signInAs(DEMO_EMAIL.andrew)
  const application = fresh
    ? await apiClient.send(endpoints.startApplication, undefined)
    : await apiClient.get(endpoints.application, undefined, { id: MU })
  const view = renderApp(<BusinessProfileSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Business profile' })

  return view
}

const countries = () => screen.getByRole('group', { name: 'Countries you’ll pay or get paid from' })

describe('Business profile', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await openSection()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows Mu Trading’s answers', async () => {
    // Act
    await openSection()

    // Assert
    expect(screen.getByRole('textbox', { name: 'What does Mu Trading do?' })).toHaveProperty(
      'value',
      expect.stringMatching(/^We import kitchenware/),
    )
    expect(within(screen.getByRole('combobox', { name: 'Industry' })).getByText('Wholesale trade')).toBeDefined()
    const inOrder = ['United Kingdom', 'Germany', 'China', 'United Arab Emirates', 'United States']
    expect(within(countries()).getAllByRole('button', { name: /^Remove/ })).toEqual(
      inOrder.map((country) => within(countries()).getByRole('button', { name: `Remove ${country}` })),
    )
    expect(screen.getByRole('radio', { name: '100k–500k', checked: true })).toBeDefined()
    expect(screen.getByRole('checkbox', { name: /Paying suppliers/, checked: true })).toBeDefined()
  })

  it('counts the description’s characters as they are typed', async () => {
    // Arrange
    await openSection({ fresh: true })

    // Act
    await userEvent.type(screen.getByRole('textbox', { name: /^What does .* do\?$/ }), 'We sell tea.')

    // Assert
    expect(screen.getByText('One or two sentences, in your own words. 12 of 500 characters.')).toBeDefined()
  })

  it('“Add country” adds a country as a chip with a way to remove it', async () => {
    // Arrange
    await openSection({ fresh: true })
    await userEvent.click(within(countries()).getByRole('button', { name: 'Add country' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'France' }))

    // Assert
    expect(within(countries()).getByRole('button', { name: 'Remove France' })).toBeDefined()
  })

  it('removing China and the UAE takes away the note about purpose codes', async () => {
    // Arrange
    await openSection()
    expect(
      screen.getByText('Payments to China and the UAE need a purpose code. We’ll ask for it when you pay.'),
    ).toBeDefined()

    // Act
    await userEvent.click(within(countries()).getByRole('button', { name: 'Remove China' }))
    await userEvent.click(within(countries()).getByRole('button', { name: 'Remove United Arab Emirates' }))

    // Assert
    expect(screen.queryByText(/need a purpose code/)).toBeNull()
  })

  it('a volume band is one choice from the row', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('radio', { name: 'Over 10m' }))

    // Assert
    const volume = within(screen.getByRole('radiogroup', { name: 'Expected monthly volume, in GBP' }))
    expect(volume.getAllByRole('radio', { checked: true })).toEqual([volume.getByRole('radio', { name: 'Over 10m' })])
  })

  it('ticking a purpose adds it to what Ledgerline is used for', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('checkbox', { name: /Payroll/ }))

    // Assert
    expect(screen.getByRole('checkbox', { name: /Payroll/, checked: true })).toBeDefined()
  })

  it('“Save and continue” with nothing answered stays, and lists every question to fix', async () => {
    // Arrange
    await openSection({ fresh: true })

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    const summary = await screen.findByRole('alert', { name: /fixing before you can continue/ })
    expect(within(summary).getByRole('heading').textContent).toBe('8 things need fixing before you can continue')
    expect(
      screen.getByRole('group', {
        name: 'Countries you’ll pay or get paid from',
        description: 'Add the countries you’ll pay or get paid from',
      }),
    ).toBeDefined()
    expect(screen.queryByText(/^Page at/)).toBeNull()
  })

  it('a link in the error summary takes the cursor to its question', async () => {
    // Arrange
    await openSection({ fresh: true })
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    const summary = await screen.findByRole('alert', { name: /fixing before you can continue/ })

    // Act
    await userEvent.click(within(summary).getByRole('link', { name: /Currencies you’ll use/ }))

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add currency' }))
  })

  it('“Save and continue” with everything answered goes to the next section that isn’t complete', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/people`)).toBeDefined()
  })
})
