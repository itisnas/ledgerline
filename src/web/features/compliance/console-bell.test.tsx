import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { allApplications } from '@/server/store/applications'
import { storeResubmission } from '@/server/store/reviews'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { ConsoleBell } from './console-bell'
import { LAMBDA } from '@/server/seeds/entity-ids'

startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup() {
  const { user, baseElement } = renderApp(<ConsoleBell />)

  /** Opens the bell once its count is in. */
  const openBell = async () => {
    await user.click(await screen.findByRole('button', { name: /^Notifications, \d+ new$/ }))

    return within(await screen.findByRole('dialog', { name: 'Notifications' }))
  }

  return { user, baseElement, openBell }
}

describe('Console bell', () => {
  it('counts the resubmissions and the reviewer’s own news', async () => {
    // Arrange: Nadia signed in, with the seeded queue (beforeEach).

    // Act
    setup()

    // Assert
    expect(await screen.findByRole('button', { name: 'Notifications, 3 new' })).toBeTruthy()
  })

  it('lists Rho’s resubmission with what changed, who reviews it and when, linking to the case', async () => {
    // Arrange
    const { openBell } = setup()

    // Act
    const bell = await openBell()

    // Assert
    expect(bell.getByText('Resubmitted · 1')).toBeTruthy()
    const link = bell.getByRole('link', { name: /Rho Analytics resubmitted/ })
    const rho = within(link)
    expect(rho.getByText('1 field changed · Owen Price')).toBeTruthy()
    expect(rho.getByText('14/12 16:20')).toBeTruthy()
    expect(link.getAttribute('href')).toBe('/compliance/applications/rho')
  })

  it('lists the reviewer’s case over the SLA, then the one Owen gave them', async () => {
    // Arrange
    const { openBell } = setup()

    // Act
    const bell = await openBell()

    // Assert
    expect(bell.getByText('Assigned to you · 2')).toBeTruthy()
    const assigned = within(bell.getByRole('list', { name: 'Assigned to you' }))
    const [kappa, lambda] = assigned.getAllByRole('link')
    expect(within(kappa).getByText('Kappa Logistics is over SLA')).toBeTruthy()
    expect(within(kappa).getByText(/^\d+ working days in review$/)).toBeTruthy()
    expect(within(lambda).getByText('Lambda Pay assigned to you')).toBeTruthy()
    expect(within(lambda).getByText('By Owen Price')).toBeTruthy()
    expect(within(lambda).getByText('03/12 10:00')).toBeTruthy()
  })

  it('says when a resubmission changed nothing', async () => {
    // Arrange
    const seeded = allApplications().find((application) => application.id === LAMBDA)
    if (!seeded) throw new Error('No Lambda Pay seeded')
    storeResubmission(seeded, '2026-12-15T10:00:00Z')
    const { openBell } = setup()

    // Act
    const bell = await openBell()

    // Assert
    const lambda = bell.getByRole('link', { name: /Lambda Pay resubmitted/ })
    expect(within(lambda).getByText('Nothing changed · Nadia Karim')).toBeTruthy()
  })

  it('has no accessibility violations, open', async () => {
    // Arrange
    const { baseElement, openBell } = setup()

    // Act
    await openBell()

    // Assert
    await expectNoAxeViolations(baseElement)
  })

  it('marks every notification read: the count goes', async () => {
    // Arrange
    const { user, openBell } = setup()
    const bell = await openBell()

    // Act
    await user.click(bell.getByRole('button', { name: 'Mark all as read' }))

    // Assert
    expect(screen.getByRole('button', { name: 'Notifications' })).toBeTruthy()
  })
})
