import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { DocumentsSection } from './documents-section'
import { LAMBDA, MU, NORTHLIGHT } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const fileOf = (name: string, type = 'application/pdf', bytes = 2048) => new File(['x'.repeat(bytes)], name, { type })

/** An application's Documents section, as seeded: Mu Trading's, with nothing uploaded, unless another is named. */
async function setup(id = MU) {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const { user, container } = renderApp(<DocumentsSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Documents' })

  const row = (name: string) => within(screen.getByRole('listitem', { name }))

  return { user, container, row }
}

describe('Documents', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('lists what a private limited company uploads, and says the licence isn’t needed', async () => {
    // Act
    const { row } = await setup()

    // Assert
    expect(row('Certificate of incorporation').getByLabelText('Upload certificate of incorporation')).toBeDefined()
    expect(row('Proof of address, dated in the last 3 months').getByLabelText('Upload proof of address')).toBeDefined()
    expect(row('Ownership chart').getByLabelText('Upload ownership chart')).toBeDefined()
    expect(row('Business bank statement').getByLabelText('Upload business bank statement')).toBeDefined()
    expect(row('Regulatory licence').getByText('Only needed for fintechs. Not needed for Mu Trading.')).toBeDefined()
    expect(row('Regulatory licence').getByText('Not needed')).toBeDefined()
  })

  it('until the entity type is chosen, the licence is only said to be for fintechs', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)

    // Act
    const { row } = await setup(NORTHLIGHT)

    // Assert
    expect(row('Regulatory licence').getByText('Only needed for fintechs.')).toBeDefined()
  })

  it('a fintech uploads its regulatory licence too', async () => {
    // Act
    const { row } = await setup(LAMBDA)

    // Assert
    expect(row('Regulatory licence').getByText(/^fca-licence\.pdf · /)).toBeDefined()
    expect(row('Regulatory licence').getByRole('button', { name: 'Remove fca-licence.pdf' })).toBeDefined()
  })

  it('an upload shows its progress, then the file with its size and date, and a way to remove it', async () => {
    // Arrange
    const { user, row } = await setup()
    const proof = () => row('Proof of address, dated in the last 3 months')

    // Act
    await user.upload(proof().getByLabelText('Upload proof of address'), fileOf('utility-bill-nov-2026.pdf'))

    // Assert
    expect(proof().getByRole('progressbar', { name: 'Uploading utility-bill-nov-2026.pdf' })).toBeDefined()
    expect(
      screen.getByRole('listitem', { name: 'Proof of address, dated in the last 3 months' }).getAttribute('aria-busy'),
    ).toBe('true')
    expect(proof().getByRole('button', { name: 'Cancel upload' })).toBe(document.activeElement)
    expect(await proof().findByText('Uploaded')).toBeDefined()
    expect(proof().getByRole('status').textContent).toBe('utility-bill-nov-2026.pdf uploaded')
    expect(proof().getByRole('button', { name: 'Remove utility-bill-nov-2026.pdf' })).toBe(document.activeElement)
    expect(proof().getByText(/^utility-bill-nov-2026\.pdf · 2 KB · uploaded \d\d\/\d\d\/\d\d$/)).toBeDefined()
    expect(proof().getByRole('button', { name: 'Remove utility-bill-nov-2026.pdf' })).toBeDefined()
  })

  it('an upload can be cancelled', async () => {
    // Arrange
    const { user, row } = await setup()
    const chart = () => row('Ownership chart')
    await user.upload(chart().getByLabelText('Upload ownership chart'), fileOf('chart.png', 'image/png'))

    // Act
    await user.click(chart().getByRole('button', { name: 'Cancel upload' }))

    // Assert
    expect(chart().queryByRole('progressbar')).toBeNull()
    expect(chart().getByLabelText('Upload ownership chart')).toBe(document.activeElement)
    expect(chart().getByRole('status').textContent).toBe('Upload cancelled')
  })

  it('a file it can’t take says why, in its row', async () => {
    // Arrange: as when the picker is set to show all files.
    const user = userEvent.setup({ applyAccept: false })
    const { row } = await setup()

    // Act
    await user.upload(
      screen.getByLabelText('Upload business bank statement'),
      fileOf('statement.docx', 'application/msword'),
    )

    // Assert
    expect(row('Business bank statement').getByText('Upload a JPG, PNG or PDF')).toBeDefined()
    expect(row('Business bank statement').queryByRole('progressbar')).toBeNull()
  })

  it('a removed document can be uploaded again', async () => {
    // Arrange
    const { user, row } = await setup(LAMBDA)

    // Act
    await user.click(screen.getByRole('button', { name: 'Remove fca-licence.pdf' }))

    // Assert
    expect(screen.queryByText(/^fca-licence\.pdf · /)).toBeNull()
    expect(row('Regulatory licence').getByLabelText('Upload regulatory licence')).toBe(document.activeElement)
    expect(row('Regulatory licence').getByRole('status').textContent).toBe('fca-licence.pdf removed')
  })

  it('says when a change couldn’t be saved', async () => {
    // Arrange
    server.use(http.put(api('/applications/:id/sections/documents'), () => unavailable('Unavailable')))
    const { user } = await setup(LAMBDA)

    // Act
    await user.click(screen.getByRole('button', { name: 'Remove fca-licence.pdf' }))

    // Assert
    expect(await screen.findByText('Couldn’t save your changes')).toBeDefined()
  })

  it('“Save and continue” with documents missing lists each one to upload', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    const summary = await screen.findByRole('alert', { name: /4 things need fixing/ })
    expect(within(summary).getByRole('link', { name: /Upload your certificate of incorporation/ })).toBeDefined()
    expect(within(summary).getByRole('link', { name: /Upload a business bank statement/ })).toBeDefined()
  })
})
