import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { KAPPA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderCase } from '@/test/render-case'
import { signInAs } from '@/test/session'
import { toast } from '@/web/lib/toast'

startMockServer()

afterEach(() => {
  // Toasts live outside the page, so one test's would still show in the next.
  toast.dismiss()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

describe('Screening', () => {
  const nav = async () => within(await screen.findByRole('navigation', { name: 'Review sections' }))
  const results = async () => within(await screen.findByRole('list', { name: 'Screening results' }))

  /** Opens Kappa's PEP hit, as a reviewer would from Screening. */
  async function openHit() {
    renderCase(KAPPA, 'screening')
    await userEvent.click(await screen.findByRole('button', { name: 'Review PEP hit' }))

    return within(await screen.findByRole('dialog', { name: 'PEP hit' }))
  }

  it('sits after the client’s sections, with how many hits are open', async () => {
    // Act
    renderCase()

    // Assert
    expect((await nav()).getByRole('link', { name: /Screening/ }).textContent).toContain('1 open')
  })

  it('lists the open hit, then who each list cleared', async () => {
    // Act
    renderCase(KAPPA, 'screening')

    // Assert
    const list = await results()
    expect(list.getByRole('listitem', { name: 'Possible PEP match: 82% name similarity' }).textContent).toContain(
      'Open',
    )
    expect(list.getByRole('listitem', { name: 'Sanctions' }).textContent).toContain(
      'Andrew Mensah and KAPPA LOGISTICS LIMITED · 4 lists',
    )
    expect(list.getByRole('listitem', { name: 'PEP' }).textContent).toContain('No matches')
  })

  it('says it hasn’t run on a case nobody has claimed', async () => {
    // Act
    renderCase('omicron', 'screening')

    // Assert
    expect(await screen.findByText('Screening runs when the case is claimed.')).toBeTruthy()
    expect((await nav()).getByRole('link', { name: /Screening/ }).textContent).toContain('Not run')
  })

  it('opens the hit beside the applicant, differences first', async () => {
    // Act
    const sheet = await openHit()

    // Assert
    expect(sheet.getByText('3 differences')).toBeTruthy()
    const birth = within(sheet.getByRole('group', { name: 'Date of birth' }))
    expect(birth.getByText('22/03/1979')).toBeTruthy()
    expect(birth.getByText('1961')).toBeTruthy()
    expect(sheet.getByText('Andrew K. Mensah · 82%')).toBeTruthy()
  })

  it('has no accessibility violations, the hit open', async () => {
    // Arrange
    await openHit()

    // Act, Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'PEP hit' }))
  })

  it('resolves the hit as a false positive with a note: it closes, and the risk drops', async () => {
    // Arrange
    const sheet = await openHit()

    // Act
    await userEvent.click(sheet.getByRole('radio', { name: /False positive/ }))
    await userEvent.type(sheet.getByRole('textbox', { name: /Note/ }), 'Different date of birth. Not our applicant.')
    await userEvent.click(sheet.getByRole('button', { name: 'Resolve hit' }))

    // Assert
    expect(await screen.findByText('Low risk')).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'PEP hit' })).toBeNull()
    expect((await nav()).getByRole('link', { name: /Screening/ }).textContent).toContain('Resolved')
  })

  it('asks for a note before resolving', async () => {
    // Arrange
    const sheet = await openHit()

    // Act
    await userEvent.click(sheet.getByRole('radio', { name: /False positive/ }))
    await userEvent.click(sheet.getByRole('button', { name: 'Resolve hit' }))

    // Assert
    expect(await sheet.findByText('Say why you resolved it this way.')).toBeTruthy()
  })

  it('shows a resolved hit’s verdict and note, with no way to change it', async () => {
    // Act
    renderCase('rho', 'screening')
    await userEvent.click(await screen.findByRole('button', { name: 'Review PEP hit' }))

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'PEP hit' }))
    expect(sheet.getByText(/False positive · Owen Price/)).toBeTruthy()
    expect(sheet.getByText('Different date of birth and nationality. Not our applicant.')).toBeTruthy()
    expect(sheet.queryByRole('button', { name: 'Resolve hit' })).toBeNull()
  })
})
