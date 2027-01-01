import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { problem } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { answerLambdasRequestsWithANewDateOfBirth } from '@/test/answer-lambda'
import { finishMuSections, submitMu } from '@/test/finish-mu'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { ReviewSection } from './review-section'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
  await signInAs(DEMO_EMAIL.andrew)
})

async function setup(id = MU) {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const { user, container } = renderApp(<ReviewSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Declarations and review' })

  const summaryOf = (section: string) => within(screen.getByRole('article', { name: section }))
  const confirmAllThree = async () => {
    await user.click(screen.getByRole('checkbox', { name: /is true and complete/ }))
    await user.click(screen.getByRole('checkbox', { name: /I’m authorised to open an account for Mu Trading/ }))
    await user.click(screen.getByRole('checkbox', { name: /politically exposed person/ }))
  }
  const openSubmit = async () => {
    await user.click(screen.getByRole('button', { name: 'Submit application' }))

    return within(await screen.findByRole('alertdialog', { name: 'Submit Mu Trading’s application?' }))
  }

  return { user, container, summaryOf, confirmAllThree, openSubmit }
}

describe('Declarations and review', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('sums up each of the other six sections, with its status and a link to edit it', async () => {
    // Act
    const { summaryOf } = await setup()

    // Assert
    const people = summaryOf('People')
    expect(people.getByText('In progress')).toBeDefined()
    expect(people.getByText('4 · ownership 100%')).toBeDefined()
    expect(people.getByText('1 of 4 verified')).toBeDefined()
    expect(people.getByRole('link', { name: 'Edit People' }).getAttribute('href')).toBe(`/onboarding/${MU}/people`)
    expect(summaryOf('Entity type').getByText('Private limited company')).toBeDefined()
    expect(summaryOf('Business profile').getByText('Wholesale trade')).toBeDefined()
    expect(summaryOf('Verify your identity').getByText('Driving licence')).toBeDefined()
    expect(summaryOf('Verify your identity').getByText('Not submitted')).toBeDefined()
    expect(summaryOf('Documents').getByText('0 of 4 required')).toBeDefined()
    expect(screen.queryByRole('article', { name: 'Declarations and review' })).toBeNull()
  })

  it('with the other sections complete, says the declarations are still to confirm', async () => {
    // Arrange
    await finishMuSections()

    // Act
    await setup()

    // Assert
    expect(screen.getByRole('button', { name: 'Submit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Confirm all three declarations to submit')).toBeDefined()
  })

  it('once submitted, can only be viewed: nothing to submit again', async () => {
    // Arrange
    await submitMu()

    // Act
    const { summaryOf } = await setup()

    // Assert
    expect(screen.queryByRole('button', { name: 'Submit application' })).toBeNull()
    expect(screen.getByText(/Read only: this application is with compliance\./)).toBeDefined()
    expect(summaryOf('People').getByRole('link', { name: 'View People' })).toBeDefined()
  })

  it('sent back by compliance, resubmits instead, once every request is answered', async () => {
    // Act
    await setup(LAMBDA)

    // Assert
    expect(screen.getByRole('button', { name: 'Resubmit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Resolve 2 requests to resubmit')).toBeDefined()
  })

  it('sent back, keeps Resubmit disabled while a section is unfinished, even with every request answered', async () => {
    // Arrange
    await answerLambdasRequestsWithANewDateOfBirth()

    // Act
    await setup(LAMBDA)

    // Assert
    expect(screen.getByRole('button', { name: 'Resubmit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Complete all sections to resubmit')).toBeDefined()
  })

  it('can’t be submitted while other sections aren’t complete, and says so', async () => {
    // Act
    await setup()

    // Assert
    const submit = screen.getByRole('button', { name: 'Submit application' })
    expect(submit.getAttribute('aria-disabled')).toBe('true')
    expect(submit.getAttribute('aria-describedby')).toBeTruthy()
    expect(screen.getByText('Complete all sections to submit')).toBeDefined()
  })

  it('with the other sections complete, waits for all three declarations', async () => {
    // Arrange
    await finishMuSections()
    const { confirmAllThree } = await setup()

    // Act
    await confirmAllThree()

    // Assert
    expect(screen.getByRole('button', { name: 'Submit application' }).getAttribute('aria-disabled')).not.toBe('true')
    expect(screen.queryByText('Confirm all three declarations to submit')).toBeNull()
  })

  it('asks before submitting, and says what that means', async () => {
    // Arrange
    await finishMuSections()
    const { confirmAllThree, openSubmit } = await setup()
    await confirmAllThree()

    // Act
    const dialog = await openSubmit()

    // Assert
    expect(dialog.getByText(/You won’t be able to edit it while we review it/)).toBeDefined()
  })

  it('Cancel leaves it as it was', async () => {
    // Arrange
    await finishMuSections()
    const { user, confirmAllThree, openSubmit } = await setup()
    await confirmAllThree()
    const dialog = await openSubmit()

    // Act
    await user.click(dialog.getByRole('button', { name: 'Cancel' }))

    // Assert
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect((await apiClient.get(endpoints.application, undefined, { id: MU })).status).toBe('draft')
  })

  it('submitting sends it to compliance and goes to the overview', async () => {
    // Arrange
    await finishMuSections()
    const { user, confirmAllThree, openSubmit } = await setup()
    await confirmAllThree()
    const dialog = await openSubmit()

    // Act
    await user.click(dialog.getByRole('button', { name: 'Submit application' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
    expect((await apiClient.get(endpoints.application, undefined, { id: MU })).status).toBe('submitted')
  })

  it('says when it couldn’t be submitted', async () => {
    // Arrange
    await finishMuSections()
    const { user, confirmAllThree, openSubmit } = await setup()
    await confirmAllThree()
    server.use(http.post(api('/applications/:id/submit'), () => problem('internal_error')))
    const dialog = await openSubmit()

    // Act
    await user.click(dialog.getByRole('button', { name: 'Submit application' }))

    // Assert
    expect(await screen.findByText('We couldn’t submit your application. Try again.')).toBeDefined()
  })
})
