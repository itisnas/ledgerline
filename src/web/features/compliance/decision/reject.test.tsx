import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { setupCase } from '@/test/setup-case'
import { signInAs } from '@/test/session'

startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup() {
  const { user } = setupCase()

  /** Opens the Reject dialog on Kappa, as Nadia would from the decision bar. */
  const openReject = async () => {
    await user.click(await screen.findByRole('button', { name: 'Reject…' }))

    return within(await screen.findByRole('dialog', { name: 'Reject Kappa Logistics?' }))
  }

  return { user, openReject }
}

describe('Reject', () => {
  it('warns that rejection is final, and asks for a reason, the client’s explanation and a note', async () => {
    // Arrange
    const { openReject } = setup()

    // Act
    const dialog = await openReject()

    // Assert
    expect(dialog.getByText('Rejection is final. The client can’t resubmit this application.')).toBeTruthy()
    const reasons = within(dialog.getByRole('radiogroup', { name: 'Reason' }))
    expect(reasons.getAllByRole('radio')).toHaveLength(5)
    expect(reasons.getByRole('radio', { name: 'Prohibited business' })).toBeTruthy()
    expect(dialog.getByRole('textbox', { name: 'Explanation for the client' })).toBeTruthy()
    expect(dialog.getByRole('textbox', { name: 'Internal note' })).toBeTruthy()
  })

  it('has no accessibility violations, the dialog open', async () => {
    // Arrange
    const { openReject } = setup()

    // Act
    await openReject()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Reject Kappa Logistics?' }))
  })

  it('asks for every answer before rejecting', async () => {
    // Arrange
    const { user, openReject } = setup()
    const dialog = await openReject()

    // Act
    await user.click(dialog.getByRole('button', { name: 'Reject application' }))

    // Assert
    expect(await dialog.findByText('Choose a reason.')).toBeTruthy()
    expect(dialog.getByText('Explain the decision to the client.')).toBeTruthy()
    expect(dialog.getByText('Write an internal note.')).toBeTruthy()
  })

  it('rejects: the case is Rejected, with no decision left to make', async () => {
    // Arrange
    const { user, openReject } = setup()
    const dialog = await openReject()
    await user.click(dialog.getByRole('radio', { name: 'Source of funds' }))
    await user.type(
      dialog.getByRole('textbox', { name: 'Explanation for the client' }),
      'We couldn’t verify the source of funds for the volumes you expect.',
    )
    await user.type(dialog.getByRole('textbox', { name: 'Internal note' }), 'Statement doesn’t support it.')

    // Act
    await user.click(dialog.getByRole('button', { name: 'Reject application' }))

    // Assert
    expect(await screen.findByText('Rejected')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull()
  })
})
