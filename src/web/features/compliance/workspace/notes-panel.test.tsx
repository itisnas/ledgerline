import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { WorkspacePage } from './workspace-page'
import { KAPPA } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.nadia)
})

const renderNotes = (appId = KAPPA) =>
  renderApp(<WorkspacePage appId={appId} section="notes" sheet={undefined} onSheet={() => {}} />)

const notes = async () => within(await screen.findByRole('list', { name: 'Internal notes' }))

const auditRows = async () =>
  within(await screen.findByRole('table', { name: 'Audit' }))
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent)

describe('Notes and audit (canvas CmpWorkspace, Notes and audit)', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderNotes()
    await notes()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('counts the case’s notes in the review sections', async () => {
    // Act
    renderNotes()

    // Assert
    const nav = within(await screen.findByRole('navigation', { name: 'Review sections' }))
    expect(nav.getByRole('link', { name: /Notes and audit/ }).textContent).toMatch(/2 notes$/)
  })

  it('shows the team’s notes, oldest first, with who wrote each and when', async () => {
    // Act
    renderNotes()

    // Assert
    const items = (await notes()).getAllByRole('listitem').map((item) => item.textContent)
    expect(items).toEqual([
      expect.stringMatching(/Owen Price · 10\/12\/26 at 14:05Address on the utility bill/),
      expect.stringMatching(/Nadia Karim · 14\/12\/26 at 09:40Agreed\./),
    ])
  })

  it('shows the case’s audit log, newest first, from its submission on', async () => {
    // Act
    renderNotes()

    // Assert
    const rows = await auditRows()
    // Kappa's seed flags a field in two sections; the canvas's Audit shows the first.
    expect(rows.slice(0, 2)).toEqual([
      '14/12/26 09:42Nadia KarimFlagged Proof of address',
      '14/12/26 09:42Nadia KarimFlagged Registered address',
    ])
    expect(rows.slice(-2)).toEqual([
      '10/12/26 09:15Nadia KarimClaimed the application',
      '08/12/26 09:00Andrew MensahSubmitted the application',
    ])
  })

  it('adds a note to the thread and empties the box for the next', async () => {
    // Arrange
    renderNotes()
    const box = await screen.findByRole('textbox', { name: 'Add an internal note' })

    // Act
    await userEvent.type(box, 'The client confirmed the move by phone.')
    await userEvent.click(screen.getByRole('button', { name: 'Add note' }))

    // Assert
    expect(await (await notes()).findByText('The client confirmed the move by phone.')).toBeTruthy()
    expect(box).toHaveProperty('value', '')
  })

  it('asks for words before it adds a note', async () => {
    // Arrange
    renderNotes()
    await notes()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Add note' }))

    // Assert
    expect(await screen.findByText('Write a note.')).toBeTruthy()
    expect((await notes()).getAllByRole('listitem')).toHaveLength(2)
  })

  it('says so when a case has no notes yet', async () => {
    // Act
    renderNotes('omicron')

    // Assert
    expect(await screen.findByText('No notes yet. Only the compliance team sees them.')).toBeTruthy()
  })
})
