import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { setupCase } from '@/test/setup-case'
import { signInAs } from '@/test/session'
import type { WorkspaceSection } from '../review-sections'
import { apiClient } from '@/web/api/client'

startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup(appId?: string, section?: WorkspaceSection) {
  const app = setupCase(appId, section)

  /** Opens the case's request, its flags in it, as Nadia would from the decision bar. */
  const openRequest = async () => {
    await app.user.click(await screen.findByRole('button', { name: /Request more information/ }))

    return within(await screen.findByRole('dialog', { name: 'Request more information' }))
  }

  return { ...app, openRequest }
}

describe('Decision bar', () => {
  it('says what stands between the case and approval: sections and hits (canvas CmpWorkspace)', async () => {
    // Act
    const { decision } = setup()

    // Assert
    expect(
      (await decision()).getByText(
        'Approve needs every section verified and every hit resolved: 3 sections and 1 hit left.',
      ),
    ).toBeTruthy()
  })

  it('says a true sanctions match blocks approval, once the reviewer marks Omicron’s Sanctions hit True', async () => {
    // Arrange
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'omicron' } })
    const { user, decision } = setup('omicron', 'screening')
    await user.click(await screen.findByRole('button', { name: 'Review Sanctions hit' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Sanctions hit' }))

    // Act
    await user.click(sheet.getByRole('radio', { name: /True match/ }))
    await user.type(sheet.getByRole('textbox', { name: /Note/ }), 'Same name, date of birth and nationality.')
    await user.click(sheet.getByRole('button', { name: 'Resolve hit' }))

    // Assert
    expect(await (await decision()).findByText('A true sanctions match blocks approval.')).toBeTruthy()
  })
})

describe('Request more information', () => {
  const NOTE = 'Thanks, Andrew. Two small things before we can finish.'

  it('gathers the flagged fields into one request, previewed as the client will see it', async () => {
    // Arrange
    const { openRequest } = setup()

    // Act
    const dialog = await openRequest()

    // Assert
    expect(dialog.getByText(/2 flagged items go to Andrew Mensah as one request/)).toBeTruthy()
    const preview = within(dialog.getByRole('group', { name: 'What the client will see' }))
    expect(preview.getByText('Compliance needs 2 things from you.')).toBeTruthy()
    expect(preview.getByText('Company details')).toBeTruthy()
    expect(preview.getByText('Documents')).toBeTruthy()
    expect(preview.getByText(/doesn’t match Companies House \(Unit 3\)/)).toBeTruthy()
    expect(preview.getByText(/The proof of address is older than 3 months/)).toBeTruthy()
  })

  it('shows the note in the preview as it is typed', async () => {
    // Arrange
    const { user, openRequest } = setup()
    const dialog = await openRequest()

    // Act
    await user.type(dialog.getByRole('textbox', { name: /Note to the client/ }), NOTE)

    // Assert
    const preview = within(dialog.getByRole('group', { name: 'What the client will see' }))
    expect(preview.getByText(`Compliance needs 2 things from you. ${NOTE}`)).toBeTruthy()
  })

  it('has no accessibility violations, the request open', async () => {
    // Arrange
    const { openRequest } = setup()

    // Act
    await openRequest()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Request more information' }))
  })

  it('sends it: the case waits on the client, and no second request can go', async () => {
    // Arrange
    const { user, decision, openRequest } = setup()
    const dialog = await openRequest()
    await user.type(dialog.getByRole('textbox', { name: /Note to the client/ }), NOTE)

    // Act
    await user.click(dialog.getByRole('button', { name: 'Send request' }))

    // Assert
    const bar = await decision()
    expect(await bar.findByText(/Waiting on Andrew Mensah: 2 requests sent/)).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Request more information' })).toBeNull()
    expect(bar.getByRole('button', { name: /Request more information/ }).getAttribute('aria-disabled')).toBe('true')
  })

  it('can’t be sent with nothing flagged', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    const { decision } = setup('rho')

    // Assert
    const bar = await decision()
    expect(bar.getByRole('button', { name: /Request more information/ }).getAttribute('aria-disabled')).toBe('true')
  })
})
