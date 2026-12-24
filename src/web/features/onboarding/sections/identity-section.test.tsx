import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { Toaster } from '@/web/components/toaster'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { IdentitySection } from './identity-section'
import { MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => {
  server.resetHandlers()
  vi.useRealTimers()
})

beforeEach(() => reset())

/** Mu Trading's Verify your identity section, as seeded: his licence chosen, its front uploaded. */
async function openSection() {
  await signInAs(DEMO_EMAIL.andrew)
  const application = await apiClient.get(endpoints.application, undefined, { id: MU })
  const view = renderApp(
    <>
      <IdentitySection application={application} />
      <Toaster />
    </>,
  )
  await screen.findByRole('heading', { level: 1, name: 'Verify your identity' })

  return view
}

const submitButton = () => screen.getByRole('button', { name: 'Submit identity check' })
const imageOf = (name: string, type = 'image/jpeg') => new File(['x'.repeat(2048)], name, { type })

describe('Verify your identity', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await openSection()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows Mu Trading’s check as on the canvas: the licence chosen, its front uploaded, and what’s left before it can be submitted', async () => {
    // Act
    await openSection()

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
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('radio', { name: /Passport/ }))

    // Assert
    expect(screen.queryByLabelText('Back')).toBeNull()
    expect(screen.getByLabelText('Photo page')).toBeDefined()
    expect(screen.queryByText('licence-front.jpg')).toBeNull()
    expect(screen.getByText('Upload your passport’s photo page and take your selfie first')).toBeDefined()
  })

  it('an uploaded file shows its name and size; a file it can’t take says why', async () => {
    // Arrange: as when the picker is set to show all files.
    const user = userEvent.setup({ applyAccept: false })
    await openSection()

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
    await openSection()
    await userEvent.upload(screen.getByLabelText('Back'), imageOf('licence-back.jpg'))
    await userEvent.click(screen.getByRole('button', { name: 'Capture' }))

    // Act
    await userEvent.click(submitButton())

    // Assert
    const done = await screen.findByRole('region', { name: 'Identity submitted' })
    expect(within(done).getByText('Driving licence · front and back')).toBeDefined()
    expect(within(done).getByText(/^Captured /)).toBeDefined()
    expect(screen.getByText('Submitted')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Save and continue' })).toBeDefined()
  })

  it('when the check can’t be submitted, it says so and stays ready to try again', async () => {
    // Arrange
    server.use(
      http.post(api('/applications/:id/identity'), () =>
        HttpResponse.json({ title: 'Unavailable', status: 503 }, { status: 503 }),
      ),
    )
    await openSection()
    await userEvent.upload(screen.getByLabelText('Back'), imageOf('licence-back.jpg'))
    await userEvent.click(screen.getByRole('button', { name: 'Capture' }))

    // Act
    await userEvent.click(submitButton())

    // Assert
    expect(await screen.findByText('We couldn’t submit your identity check. Try again.')).toBeDefined()
    expect(submitButton().getAttribute('aria-disabled')).not.toBe('true')
  })

  it('a selfie can be taken again', async () => {
    // Arrange
    await openSection()
    await userEvent.click(screen.getByRole('button', { name: 'Capture' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Retake' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Capture' })).toBeDefined()
  })

  it('a check that failed says why, and can be submitted again', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'] })
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
    const answers = {
      document: 'Passport',
      front: { name: 'passport.jpg', size: 2048 },
      selfieAt: '2026-12-15T09:59:00Z',
    } as const
    await apiClient.send(endpoints.saveIdentity, answers, { params: { id: MU } })
    await apiClient.send(endpoints.submitIdentity, undefined, { params: { id: MU } })
    vi.setSystemTime(Date.now() + 15_000)

    // Act
    await openSection()

    // Assert
    expect(screen.getByRole('alert').textContent).toBe(
      'Your check failed. Photo didn’t match the ID. Check your photos, then submit again.',
    )
    expect(submitButton().getAttribute('aria-disabled')).not.toBe('true')
  })
})
