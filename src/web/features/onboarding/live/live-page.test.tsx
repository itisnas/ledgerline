import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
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

/** The first request for the entities is answered late, with what they were when it was asked. */
async function holdEntities() {
  const asked = signal()
  const answered = signal()
  const entities = await apiClient.get(endpoints.entities)

  server.use(
    http.get(
      api(endpoints.entities.path),
      async () => {
        asked.resolve()
        await answered.promise

        return HttpResponse.json(entities)
      },
      { once: true },
    ),
  )

  return { asked: asked.promise, answer: answered.resolve }
}

/** An account row: its name, a UK IBAN of Ledgerline's grouped in fours, and an empty balance. */
const IBAN_ROW = (name: string) => new RegExp(`^${name}GB\\d{2} LDGR 4012 3456 \\d{4} \\d{2}.*0\\.00 GBP$`)

function setup() {
  const { user } = startApp(`/onboarding/${KAPPA}/live`)

  const heading = () => screen.findByRole('heading', { level: 1, name: 'Kappa Logistics is live' })

  return { user, heading }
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
    const { asked, answer } = await holdEntities()
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout'], shouldAdvanceTime: true })

    const { user, heading } = setup()
    await asked

    await vi.advanceTimersByTimeAsync(4000)
    await heading()
    answer()

    // Act
    await user.click(screen.getByRole('link', { name: 'Go to dashboard' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })).toBeTruthy()
  })
})
