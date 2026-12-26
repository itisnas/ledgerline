import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderCase } from '@/test/render-case'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { toast } from '@/web/lib/toast'

startMockServer()

afterEach(() => {
  // Toasts live outside the page, so one test's would still show in the next.
  toast.dismiss()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

describe('Decision bar', () => {
  const hint = async () => within(await screen.findByRole('region', { name: 'Decision' }))

  it('says what stands between the case and approval: sections and hits (canvas CmpWorkspace)', async () => {
    // Act
    renderCase()

    // Assert
    expect(
      (await hint()).getByText(
        'Approve needs every section verified and every hit resolved: 3 sections and 1 hit left.',
      ),
    ).toBeTruthy()
  })

  it('says a true sanctions match blocks approval, once the reviewer marks Omicron’s Sanctions hit True', async () => {
    // Arrange
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'omicron' } })
    renderCase('omicron', 'screening')
    await userEvent.click(await screen.findByRole('button', { name: 'Review Sanctions hit' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Sanctions hit' }))

    // Act
    await userEvent.click(sheet.getByRole('radio', { name: /True match/ }))
    await userEvent.type(sheet.getByRole('textbox', { name: /Note/ }), 'Same name, date of birth and nationality.')
    await userEvent.click(sheet.getByRole('button', { name: 'Resolve hit' }))

    // Assert
    expect(await (await hint()).findByText('A true sanctions match blocks approval.')).toBeTruthy()
  })
})

describe('Request more information', () => {
  const NOTE = 'Thanks, Andrew. Two small things before we can finish.'

  /** Opens Kappa's request, its two flags in it, as Nadia would from the decision bar. */
  async function openRequest() {
    renderCase()
    await userEvent.click(await screen.findByRole('button', { name: /Request more information/ }))

    return within(await screen.findByRole('dialog', { name: 'Request more information' }))
  }

  it('gathers the flagged fields into one request, previewed as the client will see it', async () => {
    // Act
    const dialog = await openRequest()

    // Assert
    expect(dialog.getByText(/2 flagged items go to Andrew Mensah as one request/)).toBeTruthy()
    const preview = within(dialog.getByRole('group', { name: 'What the client will see' }))
    expect(preview.getByText('Compliance needs 2 things from you.')).toBeTruthy()
    expect(preview.getByText(/doesn’t match Companies House \(Unit 3\)/)).toBeTruthy()
    expect(preview.getByText(/The proof of address is older than 3 months/)).toBeTruthy()
  })

  it('shows the note in the preview as it is typed', async () => {
    // Arrange
    const dialog = await openRequest()

    // Act
    await userEvent.type(dialog.getByRole('textbox', { name: /Note to the client/ }), NOTE)

    // Assert
    const preview = within(dialog.getByRole('group', { name: 'What the client will see' }))
    expect(preview.getByText(`Compliance needs 2 things from you. ${NOTE}`)).toBeTruthy()
  })

  it('has no accessibility violations, the request open', async () => {
    // Act
    await openRequest()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Request more information' }))
  })

  it('sends it: the case waits on the client, and no second request can go', async () => {
    // Arrange
    const dialog = await openRequest()
    await userEvent.type(dialog.getByRole('textbox', { name: /Note to the client/ }), NOTE)

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Send request' }))

    // Assert
    const bar = within(await screen.findByRole('region', { name: 'Decision' }))
    expect(await bar.findByText(/Waiting on Andrew Mensah: 2 requests sent/)).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Request more information' })).toBeNull()
    expect(bar.getByRole('button', { name: /Request more information/ }).getAttribute('aria-disabled')).toBe('true')
  })

  it('can’t be sent with nothing flagged', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    renderCase('rho')

    // Assert
    const bar = within(await screen.findByRole('region', { name: 'Decision' }))
    expect(bar.getByRole('button', { name: /Request more information/ }).getAttribute('aria-disabled')).toBe('true')
  })
})
