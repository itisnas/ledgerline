import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { tableRows } from '@/test/table-rows'
import { setupCase } from '@/test/setup-case'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup(appId?: string) {
  const app = setupCase(appId, 'risk')

  const factors = () => screen.findByRole('table', { name: 'Risk factors' })
  const openOverride = async () => app.user.click(await screen.findByRole('button', { name: 'Override rating…' }))

  return { ...app, factors, openOverride }
}

describe('Risk assessment', () => {
  it('shows the automatic rating, its score and the factors that made it', async () => {
    // Act
    const { factors } = setup()

    // Assert
    expect(tableRows(await factors())).toEqual([
      { Factor: 'Country risk', Value: 'United Kingdom', Adds: '+4' },
      { Factor: 'Industry', Value: 'Logistics and transport', Adds: '+8' },
      { Factor: 'Expected volumes', Value: '£100k–500k a month', Adds: '+12' },
      { Factor: 'Entity type', Value: 'Private limited company', Adds: '+4' },
      { Factor: 'Screening', Value: '1 open PEP hit', Adds: '+18' },
    ])
    expect(screen.getByText('Score 46 of 100')).toBeTruthy()
    expect(
      screen.getByText(
        'Medium because the open PEP hit adds 18. Resolving it as a false positive brings the score to 28, Low.',
      ),
    ).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    // Arrange
    const { container, factors } = setup()
    await factors()

    // Act, Assert
    await expectNoAxeViolations(container)
  })

  it('lets a lead override the rating with a reason', async () => {
    // Arrange
    const { user, openOverride } = setup()
    await openOverride()

    // Act
    await user.click(screen.getByRole('button', { name: 'High' }))
    await user.type(screen.getByRole('textbox', { name: 'Reason' }), 'Cash-heavy customers.')
    await user.click(screen.getByRole('button', { name: 'Save override' }))

    // Assert
    expect(await screen.findByText('High risk')).toBeTruthy()
    expect(await screen.findByText(/Nadia Karim set it to High: Cash-heavy customers\./)).toBeTruthy()
  })

  it('asks for a reason before overriding', async () => {
    // Arrange
    const { user, openOverride } = setup()
    await openOverride()

    // Act
    await user.click(screen.getByRole('button', { name: 'Save override' }))

    // Assert
    expect(await screen.findByText('Say why you’re changing the rating.')).toBeTruthy()
  })

  it('locks the override once the case has an approval, and says why', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'sigma' } })
    await finishReview('sigma')
    await apiClient.send(endpoints.approveApplication, { note: 'All checked.' }, { params: { id: 'sigma' } })
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    setup('sigma')

    // Assert
    const override = await screen.findByRole('button', {
      name: 'Override rating…',
      description: 'The rating can’t change once the case has an approval.',
    })
    expect(override.getAttribute('aria-disabled')).toBe('true')
  })

  it('offers an analyst no override: only leads change the rating', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const { factors } = setup('rho')

    // Assert
    await factors()
    expect(screen.queryByRole('button', { name: 'Override rating…' })).toBeNull()
  })
})
