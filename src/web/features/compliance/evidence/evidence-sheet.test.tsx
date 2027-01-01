import { screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { KAPPA, LAMBDA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { setupCase } from '@/test/setup-case'
import { signInAs } from '@/test/session'
import type { WorkspaceSection } from '../review-sections'

startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup(appId?: string, section?: WorkspaceSection) {
  const app = setupCase(appId, section)
  const { user } = app

  const openSheet = async (button: string, name: string) => {
    await user.click(await screen.findByRole('button', { name: button }))

    return within(await screen.findByRole('dialog', { name }))
  }
  /** Writes the message in the open flag dialog, and flags. */
  const sendFlag = async (label: string, message: string) => {
    const dialog = within(await screen.findByRole('dialog', { name: `Flag ${label}` }))
    const box = dialog.getByRole('textbox', { name: 'Message to the client' })
    await user.clear(box)
    await user.type(box, message)
    await user.click(dialog.getByRole('button', { name: 'Flag' }))
  }

  return { ...app, openSheet, sendFlag }
}

describe('Evidence', () => {
  it('compares the company with Companies House, mismatch first', async () => {
    // Arrange
    const { openSheet } = setup()

    // Act
    const sheet = await openSheet('Compare with Companies House', 'Companies House')

    // Assert
    const difference = within(sheet.getByRole('group', { name: 'Registered address' }))
    expect(difference.getByText('Unit 3, Trafford Park, Manchester, M17 1SN, United Kingdom')).toBeTruthy()
    expect(sheet.getByText('Active')).toBeTruthy()
  })

  it('flags the mismatch from the Companies House sheet, the way its row flags it', async () => {
    // Arrange
    const { user, fields, checkOf, openSheet, sendFlag } = setup()
    const sheet = await openSheet('Compare with Companies House', 'Companies House')

    // Act
    await user.click(sheet.getByRole('button', { name: 'Flag Registered address' }))
    await sendFlag('Registered address', 'Please confirm the address.')

    // Assert
    expect(await (await fields()).findByText('Please confirm the address.')).toBeTruthy()
    expect((await checkOf('Registered address')).getByRole('button', { name: 'Flag', pressed: true })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Companies House' })).toBeNull()
  })

  it('shows each document’s upload and the date on it, which the reviewer judges (canvas CmpDocs)', async () => {
    // Arrange
    const { openSheet } = setup(KAPPA, 'documents')

    // Act
    const sheet = await openSheet('Open proof of address', 'Proof of address')

    // Assert
    expect(sheet.getByText('Uploaded 18/11/26 · 1.1 MB · dated 02/09/26')).toBeTruthy()
  })

  it('says each document’s date in its row', async () => {
    // Act
    const { fields } = setup(KAPPA, 'documents')

    // Assert
    expect((await fields()).getByText('1.1 MB · uploaded 18/11/26 · dated 02/09/26')).toBeTruthy()
  })

  it('flags the document from its viewer, the way its row flags it', async () => {
    // Arrange
    const { user, fields, checkOf, openSheet, sendFlag } = setup(KAPPA, 'documents')
    const sheet = await openSheet('Open proof of address', 'Proof of address')

    // Act
    await user.click(sheet.getByRole('button', { name: 'Flag this document' }))
    await sendFlag('Proof of address', 'Please upload a newer one.')

    // Assert
    expect(await (await fields()).findByText('Please upload a newer one.')).toBeTruthy()
    expect((await checkOf('Proof of address')).getByRole('button', { name: 'Flag', pressed: true })).toBeTruthy()
  })

  it('offers no flag from the viewer on a case the reviewer can’t check', async () => {
    // Arrange
    const { openSheet } = setup('omicron', 'documents')

    // Act
    const sheet = await openSheet('Open proof of address', 'Proof of address')

    // Assert
    expect(sheet.queryByRole('button', { name: 'Flag this document' })).toBeNull()
  })

  it('shows the applicant’s ID result, liveness and the passport’s expiry (canvas CmpPeople)', async () => {
    // Arrange
    const { openSheet } = setup(KAPPA, 'people')

    // Act
    const sheet = await openSheet('ID results', 'Identity results')

    // Assert
    const andrew = within(sheet.getByRole('listitem', { name: 'Andrew Mensah' }))
    expect(andrew.getByText('Passed')).toBeTruthy()
    expect(andrew.getByText('0.97')).toBeTruthy()
    expect(andrew.getByText('Passport')).toBeTruthy()
    expect(andrew.getByText('14/03/2031')).toBeTruthy()
  })

  it('gives a passed check’s liveness score in its row', async () => {
    // Act
    const { fields } = setup(KAPPA, 'people')

    // Assert
    expect((await fields()).getByText('Passed · Passport · liveness 0.97')).toBeTruthy()
  })

  it('shows every person’s ID result, not only the applicant’s', async () => {
    // Arrange
    const { openSheet } = setup(LAMBDA, 'people')

    // Act
    const sheet = await openSheet('ID results', 'Identity results')

    // Assert
    expect(sheet.getByText('2 people')).toBeTruthy()
    const daniel = within(sheet.getByRole('listitem', { name: 'Daniel Osei' }))
    expect(daniel.getByText('Passed')).toBeTruthy()
    expect(daniel.getByText('0.97')).toBeTruthy()
    expect(daniel.getByText('14/03/2031')).toBeTruthy()
  })

  it('has no accessibility violations, the ID results open', async () => {
    // Arrange
    const { openSheet } = setup(LAMBDA, 'people')

    // Act
    await openSheet('ID results', 'Identity results')

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Identity results' }))
  })
})
