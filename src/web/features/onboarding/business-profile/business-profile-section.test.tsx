import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { BusinessProfileSection } from './business-profile-section'
import { MU } from '@/server/seeds/entity-ids'

startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

/** A new entity, with nothing answered yet. */
const startEntity = async () => (await apiClient.send(endpoints.startApplication, undefined)).id

/** An application's Business profile, as seeded: Mu Trading's unless another is named. */
async function setup(id = MU) {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const { user, container } = renderApp(<BusinessProfileSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Business profile' })

  const countries = () => within(screen.getByRole('group', { name: 'Countries you’ll pay or get paid from' }))
  const save = () => user.click(screen.getByRole('button', { name: 'Save and continue' }))
  const toFix = async () => within(await screen.findByRole('alert', { name: /fixing before you can continue/ }))

  return { user, container, countries, save, toFix }
}

describe('Business profile', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows Mu Trading’s answers', async () => {
    // Act
    const { countries } = await setup()

    // Assert
    expect(screen.getByRole('textbox', { name: 'What does Mu Trading do?' })).toHaveProperty(
      'value',
      expect.stringMatching(/^We import kitchenware/),
    )
    expect(within(screen.getByRole('combobox', { name: 'Industry' })).getByText('Wholesale trade')).toBeDefined()
    const inOrder = ['United Kingdom', 'Germany', 'China', 'United Arab Emirates', 'United States']
    expect(countries().getAllByRole('button', { name: /^Remove/ })).toEqual(
      inOrder.map((country) => countries().getByRole('button', { name: `Remove ${country}` })),
    )
    expect(screen.getByRole('radio', { name: '100k–500k', checked: true })).toBeDefined()
    expect(screen.getByRole('checkbox', { name: /Paying suppliers/, checked: true })).toBeDefined()
  })

  it('counts the description’s characters as they are typed', async () => {
    // Arrange
    const { user } = await setup(await startEntity())

    // Act
    await user.type(screen.getByRole('textbox', { name: /^What does .* do\?$/ }), 'We sell tea.')

    // Assert
    expect(screen.getByText('One or two sentences, in your own words. 12 of 500 characters.')).toBeDefined()
  })

  it('“Add country” adds a country as a chip with a way to remove it', async () => {
    // Arrange
    const { user, countries } = await setup(await startEntity())
    await user.click(countries().getByRole('button', { name: 'Add country' }))

    // Act
    await user.click(await screen.findByRole('menuitemcheckbox', { name: 'France' }))

    // Assert
    expect(countries().getByRole('button', { name: 'Remove France' })).toBeDefined()
  })

  it('removing China and the UAE takes away the note about purpose codes', async () => {
    // Arrange
    const { user, countries } = await setup()
    expect(
      screen.getByText('Payments to China and the UAE need a purpose code. We’ll ask for it when you pay.'),
    ).toBeDefined()

    // Act
    await user.click(countries().getByRole('button', { name: 'Remove China' }))
    await user.click(countries().getByRole('button', { name: 'Remove United Arab Emirates' }))

    // Assert
    expect(screen.queryByText(/need a purpose code/)).toBeNull()
  })

  it('a volume band is one choice from the row', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('radio', { name: 'Over 10m' }))

    // Assert
    const volume = within(screen.getByRole('radiogroup', { name: 'Expected monthly volume, in GBP' }))
    expect(volume.getAllByRole('radio', { checked: true })).toEqual([volume.getByRole('radio', { name: 'Over 10m' })])
  })

  it('ticking a purpose adds it to what Ledgerline is used for', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('checkbox', { name: /Payroll/ }))

    // Assert
    expect(screen.getByRole('checkbox', { name: /Payroll/, checked: true })).toBeDefined()
  })

  it('“Save and continue” with nothing answered stays, and lists every question to fix', async () => {
    // Arrange
    const { save, toFix } = await setup(await startEntity())

    // Act
    await save()

    // Assert
    const summary = await toFix()
    expect(summary.getByRole('heading').textContent).toBe('8 things need fixing before you can continue')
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
    const { user, save, toFix } = await setup(await startEntity())
    await save()
    const summary = await toFix()

    // Act
    await user.click(summary.getByRole('link', { name: /Currencies you’ll use/ }))

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Add currency' }))
  })

  it('“Save and continue” with everything answered goes to the next section that isn’t complete', async () => {
    // Arrange
    const { save } = await setup()

    // Act
    await save()

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/people`)).toBeDefined()
  })
})
