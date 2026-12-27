import { act, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints, type Entity } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { signal } from '@/test/signal'
import { startApp } from '@/test/start-app'
import { apiClient } from '@/web/api/client'
import { api } from '@/server/http'
import { KAPPA } from '@/server/seeds/entity-ids'

const server = startMockServer()

const APPROVED_AT = new Date('2026-12-15T10:12:00Z')

/** Nadia approves Kappa at 10:12; Andrew signs back in `later` ms after. */
async function approveKappa(later: number) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(APPROVED_AT)
  await signInAs(DEMO_EMAIL.nadia)
  await finishReview(KAPPA)
  await apiClient.send(endpoints.approveApplication, { note: 'All checked.' }, { params: { id: KAPPA } })
  vi.setSystemTime(APPROVED_AT.getTime() + later)
  await signInAs(DEMO_EMAIL.andrew)
}

/** The next request for `path` waits for `answer`, then gets `late` if it's given, or what the API says by then. */
function holdNext(path: string, late?: Entity[]) {
  const asked = signal()
  const answered = signal()

  server.use(
    http.get(
      api(path),
      async () => {
        asked.resolve()
        await answered.promise

        return late && HttpResponse.json(late)
      },
      { once: true },
    ),
  )

  return { asked: asked.promise, answer: answered.resolve }
}

/** An account row: its name, a UK IBAN of Ledgerline's grouped in fours, and an empty balance. */
const IBAN_ROW = (name: string) => new RegExp(`^${name}GB\\d{2} LDGR 4012 3456 \\d{4} \\d{2}.*0\\.00 GBP$`)

/**
 * Andrew signs in 20 seconds before the approval. What he opens now is old enough to be asked for again once the
 * accounts are open; what he opens a second before the approval isn't.
 */
async function signInBeforeApproval() {
  vi.setSystemTime(APPROVED_AT.getTime() - 20_000)
  await signInAs(DEMO_EMAIL.andrew)
}

function setup(path = `/onboarding/${KAPPA}/live`) {
  const { user, goBack } = startApp(path)

  const heading = () => screen.findByRole('heading', { level: 1, name: 'Kappa Logistics is live' })

  /** From the application, he opens the preview, and is still on it when the accounts open. */
  const goLiveDuringPreview = async () => {
    const explore = await screen.findByRole('link', { name: 'Explore what you’ll get' })
    // The sidebar has the entities too, so they're as old as the application.
    await screen.findByRole('button', { name: /^All entities, \d+ entities/ })
    vi.setSystemTime(APPROVED_AT.getTime() - 1000)
    await user.click(explore)
    await screen.findByRole('article', { name: 'Main account' })

    await approveKappa(11_000)
  }

  const backToApplication = () => {
    const banner = within(screen.getByRole('region', { name: 'Preview' }))

    return user.click(banner.getByRole('link', { name: 'View application status' }))
  }

  /** He comes back to the app from another browser tab. */
  const comeBack = () => act(() => window.dispatchEvent(new Event('visibilitychange')))

  return { user, goBack, heading, goLiveDuringPreview, backToApplication, comeBack }
}

describe('“Kappa Logistics is live” (canvas OnbApproved)', () => {
  it('says when compliance approved it, and that its accounts are open', async () => {
    // Arrange
    await approveKappa(5000)

    // Act
    const { heading } = setup()

    // Assert
    await heading()
    expect(
      screen.getByText(
        'Compliance approved your application on 15/12/26 at 10:12. Your accounts are open and ready to use.',
      ),
    ).toBeTruthy()
  })

  it('lists its three accounts, each with its own GBP IBAN, empty', async () => {
    // Arrange
    await approveKappa(5000)

    // Act
    setup()

    // Assert
    const accounts = within(await screen.findByRole('list', { name: 'Accounts' }))
    const rows = accounts.getAllByRole('listitem').map((row) => row.textContent)
    expect(rows).toEqual([
      expect.stringMatching(IBAN_ROW('Operating')),
      expect.stringMatching(IBAN_ROW('Payroll')),
      expect.stringMatching(IBAN_ROW('Client funds')),
    ])
    expect(accounts.getByRole('button', { name: /, copy Operating IBAN$/ })).toBeTruthy()
  })

  it('makes the client its Administrator, at the entity’s level of the app', async () => {
    // Arrange
    await approveKappa(5000)

    // Act
    const { heading } = setup()

    // Assert
    await heading()
    expect(screen.getByText('You’re the Administrator')).toBeTruthy()
    const crumbs = within(screen.getByRole('navigation', { name: 'Breadcrumb' }))
    expect(crumbs.getByRole('link', { name: 'Kappa Logistics' })).toBeTruthy()
    expect(crumbs.getByText('Welcome')).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    // Arrange
    await approveKappa(5000)

    // Act
    const { heading } = setup()

    // Assert
    await heading()
    await expectNoAxeViolations(document.body)
  })

  it('waits for the accounts to open when it’s opened straight after the approval', async () => {
    // Arrange
    await approveKappa(1000)
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], shouldAdvanceTime: true })

    // Act
    const { heading } = setup()
    await vi.advanceTimersByTimeAsync(4000)

    // Assert
    expect(await heading()).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /, copy .* IBAN$/ })).toHaveLength(3)
  })

  it('goes to the entity’s dashboard', async () => {
    // Arrange
    await approveKappa(5000)
    const { user, heading } = setup()
    await heading()

    // Act
    await user.click(screen.getByRole('link', { name: 'Go to dashboard' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })).toBeTruthy()
  })

  it('goes to the dashboard even if the entities were already being asked for as the accounts opened', async () => {
    // Arrange
    await approveKappa(1000)
    const beforeOpening = await apiClient.get(endpoints.entities)
    const { asked, answer } = holdNext(endpoints.entities.path, beforeOpening)
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], shouldAdvanceTime: true })

    // His application sends him on to the live page, inside the shell that has just asked for the entities. Opened
    // directly, the live page is drawn with its shell, which then asks too late.
    const { user, heading } = setup(`/onboarding/${KAPPA}`)
    await asked

    await vi.advanceTimersByTimeAsync(4000)
    await heading()
    answer()

    // Act
    await user.click(screen.getByRole('link', { name: 'Go to dashboard' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })).toBeTruthy()
  })

  it('lists the accounts even if the client saw the preview just before the approval', async () => {
    // Arrange
    await signInBeforeApproval()
    const { heading, goLiveDuringPreview, backToApplication } = setup(`/onboarding/${KAPPA}`)
    await goLiveDuringPreview()

    // Act
    await backToApplication()

    // Assert
    await heading()
    expect(screen.getAllByRole('button', { name: /, copy .* IBAN$/ })).toHaveLength(3)
  })

  it('goes to a dashboard with the accounts even if the client saw the preview just before the approval', async () => {
    // Arrange
    await signInBeforeApproval()
    const { user, heading, goLiveDuringPreview, backToApplication } = setup(`/onboarding/${KAPPA}`)
    await goLiveDuringPreview()
    await backToApplication()
    await heading()

    // Act
    await user.click(screen.getByRole('link', { name: 'Go to dashboard' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })
    expect(await screen.findAllByRole('button', { name: /copy .*IBAN/i })).toHaveLength(3)
  })

  it('opens a dashboard with the accounts even if the client left the live page before it had loaded', async () => {
    // Arrange
    await signInBeforeApproval()
    const { user, goLiveDuringPreview, backToApplication } = setup(`/onboarding/${KAPPA}`)
    await goLiveDuringPreview()

    // The shell asks for the entities, then the live page does. The hold set last gets the first request.
    const livePage = holdNext(endpoints.entities.path)
    const shell = holdNext(endpoints.entities.path)
    await backToApplication()
    await Promise.all([shell.asked, livePage.asked])
    await user.click(screen.getByRole('link', { name: 'Ledgerline home' }))
    shell.answer()
    livePage.answer()

    // Act
    await user.click(await screen.findByRole('link', { name: 'Kappa Logistics' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })
    expect(await screen.findAllByRole('button', { name: /copy .*IBAN/i })).toHaveLength(3)
  })

  it('opens a dashboard with the accounts from the entities, even if the client saw the preview just before the approval', async () => {
    // Arrange
    await signInBeforeApproval()
    const { user, goLiveDuringPreview } = setup(`/onboarding/${KAPPA}`)
    await goLiveDuringPreview()
    await user.click(screen.getByRole('link', { name: 'Ledgerline home' }))
    const kappa = await screen.findByRole('row', { name: /^Kappa Logistics.*Active/ })

    // Act
    await user.click(within(kappa).getByRole('link', { name: 'Kappa Logistics' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })
    expect(await screen.findAllByRole('button', { name: /copy .*IBAN/i })).toHaveLength(3)
  })

  it('shows the accounts on a preview that is still open when the client comes back to it', async () => {
    // Arrange
    await signInBeforeApproval()
    const { goLiveDuringPreview, comeBack } = setup(`/onboarding/${KAPPA}`)
    await goLiveDuringPreview()

    // Act
    comeBack()

    // Assert
    expect(await screen.findAllByRole('button', { name: /copy .*IBAN/i })).toHaveLength(3)
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull()
  })

  it('opens a dashboard with the accounts even if they opened while its page was first loading', async () => {
    // Arrange
    await approveKappa(1000)
    const { asked, answer } = holdNext(endpoints.entities.path)
    setup(`/entities/${KAPPA}`)
    await asked
    // A round trip of our own, so the dashboard has been told of no accounts before they open.
    await apiClient.get(endpoints.entityAccounts, undefined, { id: KAPPA })
    vi.setSystemTime(APPROVED_AT.getTime() + 5000)

    // Act
    answer()

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })
    expect(await screen.findAllByRole('button', { name: /copy .*IBAN/i })).toHaveLength(3)
  })

  it('goes to the dashboard even if the live page was still being loaded again', async () => {
    // Arrange
    await approveKappa(5000)
    const { user, goBack, heading } = setup()
    await heading()
    await user.click(screen.getByRole('link', { name: 'Ledgerline home' }))
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Go to dashboard' })).toBeNull())

    const entities = holdNext(endpoints.entities.path)
    const summary = holdNext(endpoints.entitySummary.path)
    goBack()
    await heading()
    await entities.asked

    // Act: leave for the dashboard, whose summary is on its way as the live page's entities arrive.
    await user.click(screen.getByRole('link', { name: 'Go to dashboard' }))
    await summary.asked
    entities.answer()
    // A round trip of our own, so the page has its entities before the summary is answered.
    await apiClient.get(endpoints.entities)
    summary.answer()

    // Assert
    expect(await screen.findByRole('region', { name: 'Your accounts' })).toBeTruthy()
    expect(await screen.findAllByRole('button', { name: /copy .*IBAN/i })).toHaveLength(3)
  })
})
