import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { expectNoAxeViolations } from '@/test/a11y'
import {
  answerLambdasDocumentsRequest,
  answerLambdasRequests,
  answerLambdasRequestsWithANewDateOfBirth,
} from '@/test/answer-lambda'
import { finishMuSections } from '@/test/finish-mu'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { ApplicationOverview } from './application-overview'
import { KAPPA, LAMBDA, MU, NU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

async function openOverview(id = MU) {
  await signInAs(DEMO_EMAIL.andrew)
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const view = renderApp(<ApplicationOverview application={application} />)
  await screen.findByRole('heading', { level: 1 })

  return view
}

const sectionCard = (title: string) => screen.getByRole('article', { name: title })

describe('Application overview, Draft', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openOverview()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('heads the page with the entity, its status, reference, type and last save', async () => {
    // Act
    await openOverview()

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Mu Trading' })).toBeDefined()
    // The status badge, and the first stage of the tracker.
    expect(screen.getAllByText('Draft')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Copy application ID' }).textContent).toBe('APP-2026-0457')
    expect(screen.getByText('Private limited company')).toBeDefined()
    expect(screen.getByText('Last saved 11/12/26 at 15:02')).toBeDefined()
  })

  it('sums up progress: the ring, the count, each kind of status, and the stages', async () => {
    // Act
    await openOverview()

    // Assert
    expect(screen.getByRole('img', { name: '29% of sections complete' })).toBeDefined()
    expect(screen.getByRole('heading', { level: 2, name: '2 of 7 sections complete' })).toBeDefined()
    expect(screen.getByText('2 complete · 2 in progress · 3 not started')).toBeDefined()
    const stages = within(screen.getByRole('list', { name: 'Application stages' })).getAllByRole('listitem')
    expect(stages.map((stage) => stage.textContent)).toEqual([
      '1DraftStarted 21/11/26',
      '2SubmittedWhen all 7 sections are done',
      '3In reviewUsually 2 working days',
      '4ApprovedAccounts and IBANs issued',
    ])
    expect(stages[0].getAttribute('aria-current')).toBe('step')
  })

  it('lists the seven sections in order, each with its status and what to do next', async () => {
    // Act
    await openOverview()

    // Assert
    const titles = screen
      .getAllByRole('article')
      .map((card) => within(card).getByRole('heading', { level: 3 }).textContent)
    expect(titles).toEqual([
      'Entity type',
      'Company details',
      'Business profile',
      'People',
      'Verify your identity',
      'Documents',
      'Declarations and review',
    ])
    expect(within(sectionCard('Entity type')).getByText('Complete')).toBeDefined()
    expect(within(sectionCard('Entity type')).getByRole('link', { name: 'Review Entity type' })).toBeDefined()
    expect(within(sectionCard('People')).getByText('In progress')).toBeDefined()
    expect(within(sectionCard('People')).getByRole('link', { name: 'Continue People' })).toBeDefined()
    expect(within(sectionCard('Documents')).getByText('Not started')).toBeDefined()
    expect(within(sectionCard('Documents')).getByRole('link', { name: 'Start Documents' })).toBeDefined()
  })

  it('opens a section’s page from its card', async () => {
    // Arrange
    await openOverview()

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Continue People' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/people`)).toBeDefined()
  })

  it('keeps Submit disabled, and says why', async () => {
    // Act
    await openOverview()

    // Assert
    const submit = screen.getByRole('button', {
      name: 'Submit application',
      description: 'Complete all sections to submit',
    })
    expect(submit.getAttribute('aria-disabled')).toBe('true')
  })

  it('names the slice that turns on the banking preview', async () => {
    // Arrange
    await openOverview()
    const explore = screen.getByRole('button', { name: 'Explore what you’ll get' })

    // Act
    await userEvent.hover(explore)

    // Assert
    expect(explore.getAttribute('aria-disabled')).toBe('true')
    expect((await screen.findByRole('tooltip')).textContent).toBe('The banking preview arrives in slice 4.6.')
  })

  it('shows the onboarding contact and what happens next', async () => {
    // Act
    await openOverview()

    // Assert
    const contact = screen.getByRole('region', { name: 'Your onboarding contact' })
    expect(within(contact).getByText('Elena Varga')).toBeDefined()
    expect(within(contact).getByRole('link', { name: 'onboarding@ledgerline.io' }).getAttribute('href')).toBe(
      'mailto:onboarding@ledgerline.io',
    )
    const next = within(screen.getByRole('region', { name: 'What happens next' })).getAllByRole('listitem')
    expect(next[0].textContent).toBe('Finish the remaining 5 sections. Your progress is saved as you go.')
  })

  it('a new entity starts at nothing done, with no type yet', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const started = await apiClient.send(endpoints.startApplication, undefined)

    // Act
    renderApp(<ApplicationOverview application={started} />)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'New entity' })).toBeDefined()
    expect(screen.getByRole('img', { name: '0% of sections complete' })).toBeDefined()
    expect(screen.queryByText('Private limited company')).toBeNull()
    expect(within(sectionCard('Entity type')).getByRole('link', { name: 'Start Entity type' })).toBeDefined()
  })
})

/** Mu Trading with every section finished, all three declarations confirmed, and, unless asked not to, submitted. */
async function finishMu({ submit = true } = {}) {
  await signInAs(DEMO_EMAIL.andrew)
  await finishMuSections()
  await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: MU } })
  if (submit) await apiClient.send(endpoints.submitApplication, undefined, { params: { id: MU } })
}

describe('Application overview, every section done', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
  })

  afterEach(() => vi.useRealTimers())

  it('a Draft with every section complete can be submitted, after asking', async () => {
    // Arrange
    const user = userEvent.setup()
    await finishMu({ submit: false })
    await openOverview()
    await user.click(screen.getByRole('button', { name: 'Submit application' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Submit Mu Trading’s application?' })

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Submit application' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
    expect((await apiClient.get(endpoints.application, undefined, { id: MU })).status).toBe('Submitted')
  })
})

describe('Application overview, Submitted', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
  })

  afterEach(() => vi.useRealTimers())

  it('has no accessibility violations', async () => {
    // Arrange
    await finishMu()

    // Act
    const { container } = await openOverview()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('says it has been received, and when', async () => {
    // Arrange
    await finishMu()

    // Act
    await openOverview()

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Mu Trading' })).toBeDefined()
    expect(screen.getByText('Submitted today at 10:00')).toBeDefined()
    expect(
      screen.getByText(/^We’ve received your application\. A compliance analyst will pick it up shortly/).textContent,
    ).toContain('Submitted today at 10:00.')
  })

  it('shows Submitted as the current stage, after a finished Draft', async () => {
    // Arrange
    await finishMu()

    // Act
    await openOverview()

    // Assert
    expect(screen.getByRole('heading', { level: 2, name: '7 of 7 sections complete' })).toBeDefined()
    const stages = within(screen.getByRole('list', { name: 'Application stages' })).getAllByRole('listitem')
    expect(stages.map((stage) => stage.textContent)).toEqual([
      'DraftFinished 15/12/26',
      '2SubmittedToday at 10:00 · waiting for a reviewer',
      '3In reviewUsually 2 working days',
      '4ApprovedAccounts and IBANs issued',
    ])
    expect(stages[1].getAttribute('aria-current')).toBe('step')
  })

  it('lets each section be viewed, and has nothing left to submit', async () => {
    // Arrange
    await finishMu()

    // Act
    await openOverview()

    // Assert
    expect(within(sectionCard('People')).getByRole('link', { name: 'View People' })).toBeDefined()
    expect(
      within(sectionCard('Declarations and review')).getByRole('link', { name: 'View Declarations and review' }),
    ).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Submit application' })).toBeNull()
  })

  it('says what happens next, now it is with compliance', async () => {
    // Arrange
    await finishMu()

    // Act
    await openOverview()

    // Assert
    const next = within(screen.getByRole('region', { name: 'What happens next' })).getAllByRole('listitem')
    expect(next.map((step) => step.textContent)).toEqual([
      'A compliance analyst picks up your application, usually within a working day.',
      'They check your details and documents. If they need anything, we’ll email you and list it here.',
      'Once approved, your accounts and IBANs are issued and banking unlocks.',
    ])
  })
})

/** The seeded applications compliance has: today is the canvas's, Kappa's fourth working day in review. */
function onTheBoardsDay() {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-15T10:00:00Z'))
  })

  afterEach(() => vi.useRealTimers())
}

const stagesShown = () => within(screen.getByRole('list', { name: 'Application stages' })).getAllByRole('listitem')
const nextSteps = () =>
  within(screen.getByRole('region', { name: 'What happens next' }))
    .getAllByRole('listitem')
    .map((step) => step.textContent)

describe('Application overview, In review', () => {
  onTheBoardsDay()

  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openOverview(KAPPA)

    // Assert
    await expectNoAxeViolations(container)
  })

  it('says it is being reviewed, since when, and for how long', async () => {
    // Act
    await openOverview(KAPPA)

    // Assert
    expect(screen.getByText('Submitted 08/12/26')).toBeDefined()
    expect(
      screen.getByText(
        'We’re reviewing your application. We’ll email you when there’s news. Submitted 08/12/26 · in review for 4 working days.',
      ),
    ).toBeDefined()
    expect(stagesShown().map((stage) => stage.textContent)).toEqual([
      'DraftFinished 18/11/26',
      'SubmittedOn 08/12/26',
      '3In reviewSince 10/12/26 · day 4',
      '4ApprovedAccounts and IBANs issued',
    ])
    expect(stagesShown()[2].getAttribute('aria-current')).toBe('step')
  })

  it('can only be viewed, and names who is reviewing it', async () => {
    // Act
    await openOverview(KAPPA)

    // Assert
    expect(within(sectionCard('Documents')).getByRole('link', { name: 'View Documents' })).toBeDefined()
    expect(screen.queryByRole('button', { name: /Submit application/ })).toBeNull()
    expect(nextSteps()[0]).toBe('Nadia Karim from compliance is checking your details and documents.')
  })
})

describe('Application overview, More information needed', () => {
  onTheBoardsDay()

  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openOverview(LAMBDA)

    // Assert
    await expectNoAxeViolations(container)
  })

  it('lists compliance’s requests in their words, each linking to its section', async () => {
    // Act
    await openOverview(LAMBDA)

    // Assert
    const requests = screen.getByRole('region', { name: 'Requests from compliance' })
    expect(
      within(requests).getByRole('heading', { name: 'We need 2 more things before we can finish our review' }),
    ).toBeDefined()
    expect(within(requests).getByText('From Nadia Karim, Ledgerline compliance · 12/12/26 at 11:30')).toBeDefined()
    expect(within(requests).getByText('2 open')).toBeDefined()
    expect(within(requests).getByText('“Please confirm Daniel Osei’s date of birth.”')).toBeDefined()
    expect(within(requests).getByRole('link', { name: 'Go to Documents' }).getAttribute('href')).toBe(
      `/onboarding/${LAMBDA}/documents`,
    )
  })

  it('shows the reviewer’s note above the requests, the moment they are sent', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const note = 'Thanks, Andrew. Two small things before we can finish.'
    await apiClient.send(endpoints.requestInfo, { note }, { params: { id: KAPPA } })

    // Act
    await openOverview(KAPPA)

    // Assert
    const requests = screen.getByRole('region', { name: 'Requests from compliance' })
    expect(within(requests).getByText(`“${note}”`)).toBeDefined()
    expect(within(requests).getByRole('link', { name: 'Go to Company details' })).toBeDefined()
  })

  it('with one request answered, counts only the one left, and marks the other answered', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasDocumentsRequest()

    // Act
    await openOverview(LAMBDA)

    // Assert
    const requests = screen.getByRole('region', { name: 'Requests from compliance' })
    expect(
      within(requests).getByRole('heading', { name: 'We need 1 more thing before we can finish our review' }),
    ).toBeDefined()
    expect(within(requests).getByText('1 open')).toBeDefined()
    expect(within(within(requests).getByRole('listitem', { name: 'Documents' })).getByText('Answered')).toBeDefined()
    expect(nextSteps()[0]).toBe('Resolve 1 request from compliance. Each one links to its section.')
  })

  it('marks the sections to fix, and waits on the client', async () => {
    // Act
    await openOverview(LAMBDA)

    // Assert
    const people = sectionCard('People')
    expect(within(people).getByText('Action required')).toBeDefined()
    expect(within(people).getByText('Please confirm Daniel Osei’s date of birth.')).toBeDefined()
    expect(within(people).getByRole('link', { name: 'Fix this People' })).toBeDefined()
    expect(stagesShown().map((stage) => stage.textContent)).toEqual([
      'DraftFinished 02/11/26',
      'SubmittedOn 01/12/26',
      '3In reviewWaiting on 2 items from you',
      '4ApprovedAfter you resubmit',
    ])
  })

  it('keeps Resubmit disabled until every request is answered, and says why', async () => {
    // Act
    await openOverview(LAMBDA)

    // Assert
    expect(screen.getByRole('button', { name: 'Resubmit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Resolve 2 requests to resubmit')).toBeDefined()
  })

  it('keeps Resubmit disabled while a section is unfinished, even with every request answered', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequestsWithANewDateOfBirth()

    // Act
    await openOverview(LAMBDA)

    // Assert
    expect(screen.getByRole('button', { name: 'Resubmit application' }).getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByText('Complete all sections to resubmit')).toBeDefined()
  })

  it('with every request answered, resubmits after asking: back in review', async () => {
    // Arrange
    const user = userEvent.setup()
    await signInAs(DEMO_EMAIL.andrew)
    await answerLambdasRequests()
    await openOverview(LAMBDA)
    await user.click(screen.getByRole('button', { name: 'Resubmit application' }))
    const dialog = await screen.findByRole('alertdialog', { name: 'Resubmit Lambda Pay’s application?' })

    // Act
    await user.click(within(dialog).getByRole('button', { name: 'Resubmit application' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${LAMBDA}`)).toBeDefined()
    expect((await apiClient.get(endpoints.application, undefined, { id: LAMBDA })).status).toBe('In review')
  })
})

describe('Application overview, Rejected', () => {
  onTheBoardsDay()

  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openOverview(NU)

    // Assert
    await expectNoAxeViolations(container)
  })

  it('gives the decision and its reason, with a way to ask about it', async () => {
    // Act
    await openOverview(NU)

    // Assert
    const decision = screen.getByRole('region', { name: 'Decision from compliance' })
    expect(within(decision).getByRole('heading', { name: 'We can’t open an account for Nu Ventures' })).toBeDefined()
    expect(within(decision).getByText('Ledgerline compliance · Decided 28/11/26')).toBeDefined()
    expect(within(decision).getByText('Final')).toBeDefined()
    expect(within(decision).getByText('We couldn’t verify the source of funds. This decision is final.')).toBeDefined()
    expect(within(decision).getByRole('link', { name: 'Contact your onboarding team' }).getAttribute('href')).toBe(
      'mailto:onboarding@ledgerline.io',
    )
  })

  it('is closed: every stage passed, ending Rejected, and nothing to do but view', async () => {
    // Act
    await openOverview(NU)

    // Assert
    expect(screen.getByText('Closed 28/11/26')).toBeDefined()
    expect(stagesShown().map((stage) => stage.textContent)).toEqual([
      'Draft20/10/26',
      'Submitted04/11/26',
      'In review06/11/26',
      'RejectedRejected 28/11/26',
    ])
    expect(within(sectionCard('People')).getByRole('link', { name: 'View People' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Explore what you’ll get' })).toBeNull()
    expect(nextSteps()[0]).toBe('Your application is closed and can’t be edited.')
  })
})
