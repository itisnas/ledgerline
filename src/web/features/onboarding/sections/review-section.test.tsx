import { screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { Toaster } from '@/web/components/toaster'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { expectNoAxeViolations } from '@/test/a11y'
import { answerLambdasRequestsWithANewDateOfBirth } from '@/test/answer-lambda'
import { finishMuSections } from '@/test/finish-mu'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { ReviewSection } from './review-section'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())

beforeEach(() => {
  reset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
})

afterEach(() => vi.useRealTimers())

/** Mu Trading's Declarations and review: as seeded, with its other six sections finished first, or submitted. */
async function openSection({ finished = false, submitted = false, id = MU } = {}) {
  await signInAs(DEMO_EMAIL.andrew)
  if (finished || submitted) await finishMuSections()

  if (submitted) {
    await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: MU } })
    await apiClient.send(endpoints.submitApplication, undefined, { params: { id: MU } })
  }

  const application = await apiClient.get(endpoints.application, undefined, { id })
  const view = renderApp(
    <>
      <ReviewSection application={application} />
      <Toaster />
    </>,
  )
  await screen.findByRole('heading', { level: 1, name: 'Declarations and review' })

  return view
}

const summaryOf = (section: string) => screen.getByRole('article', { name: section })

async function confirmAllThree(user: UserEvent) {
  await user.click(screen.getByRole('checkbox', { name: /is true and complete/ }))
  await user.click(screen.getByRole('checkbox', { name: /I’m authorised to open an account for Mu Trading/ }))
  await user.click(screen.getByRole('checkbox', { name: /politically exposed person/ }))
}

describe('Declarations and review', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openSection()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('sums up each of the other six sections, with its status and a link to edit it', async () => {
    // Act
    await openSection()

    // Assert
    const people = summaryOf('People')
    expect(within(people).getByText('In progress')).toBeDefined()
    expect(within(people).getByText('4 · ownership 100%')).toBeDefined()
    expect(within(people).getByText('1 of 4 verified')).toBeDefined()
    expect(within(people).getByRole('link', { name: 'Edit People' }).getAttribute('href')).toBe(
      `/onboarding/${MU}/people`,
    )
    expect(within(summaryOf('Entity type')).getByText('Private limited company')).toBeDefined()
    expect(within(summaryOf('Business profile')).getByText('Wholesale trade')).toBeDefined()
    expect(within(summaryOf('Verify your identity')).getByText('Driving licence')).toBeDefined()
    expect(within(summaryOf('Documents')).getByText('0 of 4 required')).toBeDefined()
    expect(screen.queryByRole('article', { name: 'Declarations and review' })).toBeNull()
  })

  it('with the other sections complete, says the declarations are still to confirm', async () => {
    // Act
    await openSection({ finished: true })

    // Assert
    expect(screen.getByRole('button', { name: 'Submit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Confirm all three declarations to submit')).toBeDefined()
  })

  it('once submitted, can only be viewed: nothing to submit again', async () => {
    // Act
    await openSection({ submitted: true })

    // Assert
    expect(screen.queryByRole('button', { name: 'Submit application' })).toBeNull()
    expect(screen.getByText(/Read only: this application is with compliance\./)).toBeDefined()
    expect(within(summaryOf('People')).getByRole('link', { name: 'View People' })).toBeDefined()
  })

  it('sent back by compliance, resubmits instead, once every request is answered', async () => {
    // Act
    await openSection({ id: LAMBDA })

    // Assert
    expect(screen.getByRole('button', { name: 'Resubmit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Resolve 2 requests to resubmit')).toBeDefined()
  })

  it('sent back, keeps Resubmit disabled while a section is unfinished, even with every request answered', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequestsWithANewDateOfBirth()

    // Act
    await openSection({ id: LAMBDA })

    // Assert
    expect(screen.getByRole('button', { name: 'Resubmit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Complete all sections to resubmit')).toBeDefined()
  })

  it('can’t be submitted while other sections aren’t complete, and says so', async () => {
    // Act
    await openSection()

    // Assert
    const submit = screen.getByRole('button', { name: 'Submit application' })
    expect(submit.getAttribute('aria-disabled')).toBe('true')
    expect(submit.getAttribute('aria-describedby')).toBeTruthy()
    expect(screen.getByText('Complete all sections to submit')).toBeDefined()
  })

  it('with the other sections complete, waits for all three declarations', async () => {
    // Arrange
    const user = userEvent.setup()
    await openSection({ finished: true })

    // Act
    await confirmAllThree(user)

    // Assert
    expect(screen.getByRole('button', { name: 'Submit application' }).getAttribute('aria-disabled')).not.toBe('true')
    expect(screen.queryByText('Confirm all three declarations to submit')).toBeNull()
  })

  it('asks before submitting, and says what that means', async () => {
    // Arrange
    const user = userEvent.setup()
    await openSection({ finished: true })
    await confirmAllThree(user)

    // Act
    await user.click(screen.getByRole('button', { name: 'Submit application' }))

    // Assert
    const dialog = await screen.findByRole('alertdialog', { name: 'Submit Mu Trading’s application?' })
    expect(within(dialog).getByText(/You won’t be able to edit it while we review it/)).toBeDefined()
  })

  it('Cancel leaves it as it was', async () => {
    // Arrange
    const user = userEvent.setup()
    await openSection({ finished: true })
    await confirmAllThree(user)
    await user.click(screen.getByRole('button', { name: 'Submit application' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Submit Mu Trading’s application?' })

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))

    // Assert
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((await apiClient.get(endpoints.application, undefined, { id: MU })).status).toBe('Draft')
  })

  it('submitting sends it to compliance and goes to the overview', async () => {
    // Arrange
    const user = userEvent.setup()
    await openSection({ finished: true })
    await confirmAllThree(user)
    await user.click(screen.getByRole('button', { name: 'Submit application' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Submit Mu Trading’s application?' })

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Submit application' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
    expect((await apiClient.get(endpoints.application, undefined, { id: MU })).status).toBe('Submitted')
  })

  it('says when it couldn’t be submitted', async () => {
    // Arrange
    const user = userEvent.setup()
    await openSection({ finished: true })
    await confirmAllThree(user)
    server.use(
      http.post(api('/applications/:id/submit'), () => HttpResponse.json({ title: 'Server error' }, { status: 500 })),
    )
    await user.click(screen.getByRole('button', { name: 'Submit application' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Submit Mu Trading’s application?' })

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Submit application' }))

    // Assert
    expect(await screen.findByText('We couldn’t submit your application. Try again.')).toBeDefined()
  })
})
