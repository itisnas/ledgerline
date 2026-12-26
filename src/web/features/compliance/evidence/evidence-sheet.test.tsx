import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { KAPPA, LAMBDA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { checkOf, fields, renderCase } from '@/test/render-case'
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

describe('Evidence', () => {
  it('compares the company with Companies House, mismatch first', async () => {
    // Arrange
    renderCase()

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Compare with Companies House' }))

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Companies House' }))
    const difference = within(sheet.getByRole('group', { name: 'Registered address' }))
    expect(difference.getByText('Unit 3, Trafford Park, Manchester, M17 1SN, United Kingdom')).toBeTruthy()
  })

  it('flags the mismatch from the Companies House sheet, the way its row flags it', async () => {
    // Arrange
    renderCase()
    await userEvent.click(await screen.findByRole('button', { name: 'Compare with Companies House' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Companies House' }))

    // Act
    await userEvent.click(sheet.getByRole('button', { name: 'Flag Registered address' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Flag Registered address' }))
    const message = dialog.getByRole('textbox', { name: 'Message to the client' })
    await userEvent.clear(message)
    await userEvent.type(message, 'Please confirm the address.')
    await userEvent.click(dialog.getByRole('button', { name: 'Flag' }))

    // Assert
    expect(await (await fields()).findByText('Please confirm the address.')).toBeTruthy()
    expect((await checkOf('Registered address')).getByRole('button', { name: 'Flag', pressed: true })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Companies House' })).toBeNull()
  })

  it('shows each document’s upload and the date on it, which the reviewer judges (canvas CmpDocs)', async () => {
    // Arrange
    renderCase(KAPPA, 'documents')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Open proof of address' }))

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Proof of address' }))
    expect(sheet.getByText('Uploaded 18/11/26 · 1.1 MB · dated 02/09/26')).toBeTruthy()
  })

  it('says each document’s date in its row', async () => {
    // Act
    renderCase(KAPPA, 'documents')

    // Assert
    expect((await fields()).getByText('1.1 MB · uploaded 18/11/26 · dated 02/09/26')).toBeTruthy()
  })

  it('flags the document from its viewer, the way its row flags it', async () => {
    // Arrange
    renderCase(KAPPA, 'documents')
    await userEvent.click(await screen.findByRole('button', { name: 'Open proof of address' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Proof of address' }))

    // Act
    await userEvent.click(sheet.getByRole('button', { name: 'Flag this document' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Flag Proof of address' }))
    const message = dialog.getByRole('textbox', { name: 'Message to the client' })
    await userEvent.clear(message)
    await userEvent.type(message, 'Please upload a newer one.')
    await userEvent.click(dialog.getByRole('button', { name: 'Flag' }))

    // Assert
    expect(await (await fields()).findByText('Please upload a newer one.')).toBeTruthy()
    expect((await checkOf('Proof of address')).getByRole('button', { name: 'Flag', pressed: true })).toBeTruthy()
  })

  it('offers no flag from the viewer on a case the reviewer can’t check', async () => {
    // Arrange
    renderCase('omicron', 'documents')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Open proof of address' }))

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Proof of address' }))
    expect(sheet.queryByRole('button', { name: 'Flag this document' })).toBeNull()
  })

  it('shows the applicant’s ID result, liveness and the passport’s expiry (canvas CmpPeople)', async () => {
    // Arrange
    renderCase(KAPPA, 'people')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'ID results' }))

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Identity results' }))
    const andrew = within(sheet.getByRole('listitem', { name: 'Andrew Mensah' }))
    expect(andrew.getByText('Passed')).toBeTruthy()
    expect(andrew.getByText('0.97')).toBeTruthy()
    expect(andrew.getByText('Passport')).toBeTruthy()
    expect(andrew.getByText('14/03/2031')).toBeTruthy()
  })

  it('gives a passed check’s liveness score in its row', async () => {
    // Act
    renderCase(KAPPA, 'people')

    // Assert
    expect((await fields()).getByText('Passed · Passport · liveness 0.97')).toBeTruthy()
  })

  it('shows every person’s ID result, not only the applicant’s', async () => {
    // Arrange
    renderCase(LAMBDA, 'people')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'ID results' }))

    // Assert
    const sheet = within(await screen.findByRole('dialog', { name: 'Identity results' }))
    expect(sheet.getByText('2 people')).toBeTruthy()
    const daniel = within(sheet.getByRole('listitem', { name: 'Daniel Osei' }))
    expect(daniel.getByText('Passed')).toBeTruthy()
    expect(daniel.getByText('0.97')).toBeTruthy()
    expect(daniel.getByText('14/03/2031')).toBeTruthy()
  })

  it('has no accessibility violations, the ID results open', async () => {
    // Arrange
    renderCase(LAMBDA, 'people')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'ID results' }))

    // Assert
    await expectNoAxeViolations(await screen.findByRole('dialog', { name: 'Identity results' }))
  })
})
