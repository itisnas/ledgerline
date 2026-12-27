import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { failAndrewsIdCheck } from '@/test/fail-id-check'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { IdentitySection } from './identity-section'
import { MU } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const imageOf = (name: string, type = 'image/jpeg') => new File(['x'.repeat(2048)], name, { type })

/** Mu Trading's Verify your identity section, as seeded: his licence chosen, its front uploaded. */
async function setup() {
  const application = await apiClient.get(endpoints.application, undefined, { id: MU })
  const { user, container } = renderApp(<IdentitySection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Verify your identity' })

  const takeSelfie = () => user.click(screen.getByRole('button', { name: 'Capture' }))
  /** What the seeded check still needs. */
  const addBackAndSelfie = async () => {
    await user.upload(screen.getByLabelText('Back'), imageOf('licence-back.jpg'))
    await takeSelfie()
  }
  const submitButton = () => screen.getByRole('button', { name: 'Submit identity check' })
  const submit = () => user.click(submitButton())

  return { user, container, takeSelfie, addBackAndSelfie, submitButton, submit }
}

describe('Verify your identity', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows Mu Trading’s check as on the canvas: the licence chosen, its front uploaded, and what’s left before it can be submitted', async () => {
    // Act
    await setup()

    // Assert
    expect(screen.getByRole('radio', { name: /Driving licence/ }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText('licence-front.jpg')).toBeDefined()
    expect(screen.getByText('· 1.8 MB')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Replace the front' })).toBeDefined()
    expect(screen.getByLabelText('Back')).toBeDefined()
    const submit = screen.getByRole('button', {
      name: 'Submit identity check',
      description: 'Upload the back of your licence and take your selfie first',
    })
    expect(submit.getAttribute('aria-disabled')).toBe('true')
  })

  it('a passport is its photo page only, and the licence already uploaded isn’t kept as it', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('radio', { name: /Passport/ }))

    // Assert
    expect(screen.queryByLabelText('Back')).toBeNull()
    expect(screen.getByLabelText('Photo page')).toBeDefined()
    expect(screen.queryByText('licence-front.jpg')).toBeNull()
    expect(screen.getByText('Upload your passport’s photo page and take your selfie first')).toBeDefined()
  })

  it('an uploaded file shows its name and size; a file it can’t take says why', async () => {
    // Arrange: as when the picker is set to show all files.
    const user = userEvent.setup({ applyAccept: false })
    await setup()

    // Act
    await user.upload(screen.getByLabelText('Back'), imageOf('licence-back.heic', 'image/heic'))
    const refused = screen.getByText('Upload a JPG, PNG or PDF')
    await user.upload(screen.getByLabelText('Back'), imageOf('licence-back.png', 'image/png'))

    // Assert
    expect(refused).toBeDefined()
    expect(screen.getByText('licence-back.png')).toBeDefined()
    expect(screen.queryByText('Upload a JPG, PNG or PDF')).toBeNull()
  })

  it('once everything is in, submitting shows “Identity submitted” with what was sent, and moves on', async () => {
    // Arrange
    const { addBackAndSelfie, submit } = await setup()
    await addBackAndSelfie()

    // Act
    await submit()

    // Assert
    const done = await screen.findByRole('region', { name: 'Identity submitted' })
    expect(within(done).getByText('Driving licence · front and back')).toBeDefined()
    expect(within(done).getByText(/^Captured /)).toBeDefined()
    expect(screen.getByText('Submitted')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Save and continue' })).toBeDefined()
  })

  it('when the check can’t be submitted, it says so and stays ready to try again', async () => {
    // Arrange
    server.use(http.post(api('/applications/:id/identity'), () => unavailable('Unavailable')))
    const { addBackAndSelfie, submitButton, submit } = await setup()
    await addBackAndSelfie()

    // Act
    await submit()

    // Assert
    expect(await screen.findByText('We couldn’t submit your identity check. Try again.')).toBeDefined()
    expect(submitButton().getAttribute('aria-disabled')).not.toBe('true')
  })

  it('a selfie can be taken again', async () => {
    // Arrange
    const { user, takeSelfie } = await setup()
    await takeSelfie()

    // Act
    await user.click(screen.getByRole('button', { name: 'Retake' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Capture' })).toBeDefined()
  })

  it('a check that failed says why, and can be submitted again', async () => {
    // Arrange
    await failAndrewsIdCheck()

    // Act
    const { submitButton } = await setup()

    // Assert
    expect(screen.getByRole('alert').textContent).toBe(
      'Your check failed. Photo didn’t match the ID. Check your photos, then submit again.',
    )
    expect(submitButton().getAttribute('aria-disabled')).not.toBe('true')
  })
})
