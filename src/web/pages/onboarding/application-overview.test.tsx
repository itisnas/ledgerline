import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ALL_DECLARED } from '@/domain/declarations'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { expectNoAxeViolations } from '@/test/a11y'
import { finishMuSections } from '@/test/finish-mu'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { ApplicationOverview } from './application-overview'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

async function openOverview(id = 'mu') {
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
    const titles = screen.getAllByRole('article').map((card) => within(card).getByRole('heading', { level: 3 }).textContent)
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
    expect(await screen.findByText('Page at /onboarding/mu/people')).toBeDefined()
  })

  it('keeps Submit disabled, and says why', async () => {
    // Act
    await openOverview()

    // Assert
    const submit = screen.getByRole('button', { name: 'Submit application', description: 'Complete all sections to submit' })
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
    expect(within(contact).getByRole('link', { name: 'onboarding@ledgerline.io' }).getAttribute('href')).toBe('mailto:onboarding@ledgerline.io')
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
  await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: 'mu' } })
  if (submit) await apiClient.send(endpoints.submitApplication, undefined, { params: { id: 'mu' } })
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
    expect(await screen.findByText('Page at /onboarding/mu')).toBeDefined()
    expect((await apiClient.get(endpoints.application, undefined, { id: 'mu' })).status).toBe('Submitted')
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
    expect(screen.getByText(/^We’ve received your application\. A compliance analyst will pick it up shortly/).textContent).toContain('Submitted today at 10:00.')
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
    expect(within(sectionCard('Declarations and review')).getByRole('link', { name: 'View Declarations and review' })).toBeDefined()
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

describe('Application overview, other statuses', () => {
  it('says which slice builds the view for an application in review', async () => {
    // Act
    await openOverview('kappa')

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Kappa Logistics' })).toBeDefined()
    expect(screen.getByText('The overview for an application in review arrives in slice 2.9.')).toBeDefined()
  })
})
