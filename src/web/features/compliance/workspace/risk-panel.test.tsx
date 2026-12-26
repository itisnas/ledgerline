import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { KAPPA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { renderCase } from '@/test/render-case'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { toast } from '@/web/lib/toast'

startMockServer()

afterEach(() => {
  // Toasts live outside the page, so one test's would still show in the next.
  toast.dismiss()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

describe('Risk assessment', () => {
  it('shows the automatic rating, its score and the factors that made it', async () => {
    // Act
    renderCase(KAPPA, 'risk')

    // Assert
    const factors = within(await screen.findByRole('table', { name: 'Risk factors' }))
    expect(factors.getByRole('row', { name: 'Screening 1 open PEP hit +18' })).toBeTruthy()
    expect(screen.getByText('Score 46 of 100')).toBeTruthy()
    expect(
      screen.getByText(
        'Medium because the open PEP hit adds 18. Resolving it as a false positive brings the score to 28, Low.',
      ),
    ).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = renderCase(KAPPA, 'risk')
    await screen.findByRole('table', { name: 'Risk factors' })

    // Act, Assert
    await expectNoAxeViolations(container)
  })

  it('lets a lead override the rating with a reason', async () => {
    // Arrange
    renderCase(KAPPA, 'risk')
    await userEvent.click(await screen.findByRole('button', { name: 'Override rating…' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'High' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Reason' }), 'Cash-heavy customers.')
    await userEvent.click(screen.getByRole('button', { name: 'Save override' }))

    // Assert
    expect(await screen.findByText('High risk')).toBeTruthy()
    expect(await screen.findByText(/Nadia Karim set it to High: Cash-heavy customers\./)).toBeTruthy()
  })

  it('asks for a reason before overriding', async () => {
    // Arrange
    renderCase(KAPPA, 'risk')
    await userEvent.click(await screen.findByRole('button', { name: 'Override rating…' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save override' }))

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
    renderCase('sigma', 'risk')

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
    renderCase('rho', 'risk')

    // Assert
    await screen.findByRole('table', { name: 'Risk factors' })
    expect(screen.queryByRole('button', { name: 'Override rating…' })).toBeNull()
  })
})
