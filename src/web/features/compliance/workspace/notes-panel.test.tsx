import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { setupCase } from '@/test/setup-case'
import { tableRows } from '@/test/table-rows'

startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup(appId?: string) {
  const app = setupCase(appId, 'notes')

  const notes = async () => within(await screen.findByRole('list', { name: 'Internal notes' }))
  const auditRows = async () => tableRows(await screen.findByRole('table', { name: 'Audit' }))

  return { ...app, notes, auditRows }
}

describe('Notes and audit (canvas CmpWorkspace, Notes and audit)', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container, notes } = setup()
    await notes()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('counts the case’s notes in the review sections', async () => {
    // Act
    const { nav } = setup()

    // Assert
    expect((await nav()).getByRole('link', { name: /Notes and audit/ }).textContent).toMatch(/2 notes$/)
  })

  it('shows the team’s notes, oldest first, with who wrote each and when', async () => {
    // Act
    const { notes } = setup()

    // Assert
    const items = (await notes()).getAllByRole('listitem').map((item) => item.textContent)
    expect(items).toEqual([
      expect.stringMatching(/Owen Price · 10\/12\/26 at 14:05Address on the utility bill/),
      expect.stringMatching(/Nadia Karim · 14\/12\/26 at 09:40Agreed\./),
    ])
  })

  it('shows the case’s audit log, newest first, from its submission on', async () => {
    // Act
    const { auditRows } = setup()

    // Assert
    const rows = await auditRows()
    // Kappa's seed flags a field in two sections; the canvas's Audit shows the first.
    expect(rows.slice(0, 2)).toEqual([
      { When: '14/12/26 09:42', Who: 'Nadia Karim', What: 'Flagged Proof of address' },
      { When: '14/12/26 09:42', Who: 'Nadia Karim', What: 'Flagged Registered address' },
    ])
    expect(rows.slice(-2)).toEqual([
      { When: '10/12/26 09:15', Who: 'Nadia Karim', What: 'Claimed the application' },
      { When: '08/12/26 09:00', Who: 'Andrew Mensah', What: 'Submitted the application' },
    ])
  })

  it('adds a note to the thread and empties the box for the next', async () => {
    // Arrange
    const { user, notes } = setup()
    const box = await screen.findByRole('textbox', { name: 'Add an internal note' })

    // Act
    await user.type(box, 'The client confirmed the move by phone.')
    await user.click(screen.getByRole('button', { name: 'Add note' }))

    // Assert
    expect(await (await notes()).findByText('The client confirmed the move by phone.')).toBeTruthy()
    expect(box).toHaveProperty('value', '')
  })

  it('asks for words before it adds a note', async () => {
    // Arrange
    const { user, notes } = setup()
    await notes()

    // Act
    await user.click(screen.getByRole('button', { name: 'Add note' }))

    // Assert
    expect(await screen.findByText('Write a note.')).toBeTruthy()
    expect((await notes()).getAllByRole('listitem')).toHaveLength(2)
  })

  it('says so when a case has no notes yet', async () => {
    // Act
    setup('omicron')

    // Assert
    expect(await screen.findByText('No notes yet. Only the compliance team sees them.')).toBeTruthy()
  })
})
