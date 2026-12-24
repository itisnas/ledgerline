import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { Toaster } from '@/web/components/toaster'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { DocumentsSection } from './documents-section'
import { LAMBDA, MU, NORTHLIGHT } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(() => reset())

/** An application's Documents section, as seeded: Mu Trading's, with nothing uploaded, unless another is named. */
async function openSection(id = MU, email = DEMO_EMAIL.andrew) {
  await signInAs(email)
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const view = renderApp(
    <>
      <DocumentsSection application={application} />
      <Toaster />
    </>,
  )
  await screen.findByRole('heading', { level: 1, name: 'Documents' })

  return view
}

const row = (name: string) => screen.getByRole('listitem', { name })
const fileOf = (name: string, type = 'application/pdf', bytes = 2048) => new File(['x'.repeat(bytes)], name, { type })

/** Long enough for the mock upload to finish. */
const UPLOADED = { timeout: 3000 }

describe('Documents', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await openSection()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('lists what a private limited company uploads, and says the licence isn’t needed', async () => {
    // Act
    await openSection()

    // Assert
    expect(
      within(row('Certificate of incorporation')).getByLabelText('Upload certificate of incorporation'),
    ).toBeDefined()
    expect(
      within(row('Proof of address, dated in the last 3 months')).getByLabelText('Upload proof of address'),
    ).toBeDefined()
    expect(within(row('Ownership chart')).getByLabelText('Upload ownership chart')).toBeDefined()
    expect(within(row('Business bank statement')).getByLabelText('Upload business bank statement')).toBeDefined()
    expect(
      within(row('Regulatory licence')).getByText('Only needed for fintechs. Not needed for Mu Trading.'),
    ).toBeDefined()
    expect(within(row('Regulatory licence')).getByText('Not needed')).toBeDefined()
  })

  it('until the entity type is chosen, the licence is only said to be for fintechs', async () => {
    // Act
    await openSection(NORTHLIGHT, DEMO_EMAIL.sam)

    // Assert
    expect(within(row('Regulatory licence')).getByText('Only needed for fintechs.')).toBeDefined()
  })

  it('a fintech uploads its regulatory licence too', async () => {
    // Act
    await openSection(LAMBDA)

    // Assert
    expect(within(row('Regulatory licence')).getByText(/^fca-licence\.pdf · /)).toBeDefined()
    expect(within(row('Regulatory licence')).getByRole('button', { name: 'Remove fca-licence.pdf' })).toBeDefined()
  })

  it('an upload shows its progress, then the file with its size and date, and a way to remove it', async () => {
    // Arrange
    await openSection()
    const proof = () => row('Proof of address, dated in the last 3 months')

    // Act
    await userEvent.upload(
      within(proof()).getByLabelText('Upload proof of address'),
      fileOf('utility-bill-nov-2026.pdf'),
    )

    // Assert
    expect(within(proof()).getByRole('progressbar', { name: 'Uploading utility-bill-nov-2026.pdf' })).toBeDefined()
    expect(proof().getAttribute('aria-busy')).toBe('true')
    expect(within(proof()).getByRole('button', { name: 'Cancel upload' })).toBe(document.activeElement)
    expect(await within(proof()).findByText('Uploaded', undefined, UPLOADED)).toBeDefined()
    expect(within(proof()).getByRole('status').textContent).toBe('utility-bill-nov-2026.pdf uploaded')
    expect(within(proof()).getByRole('button', { name: 'Remove utility-bill-nov-2026.pdf' })).toBe(
      document.activeElement,
    )
    expect(within(proof()).getByText(/^utility-bill-nov-2026\.pdf · 2 KB · uploaded \d\d\/\d\d\/\d\d$/)).toBeDefined()
    expect(within(proof()).getByRole('button', { name: 'Remove utility-bill-nov-2026.pdf' })).toBeDefined()
  })

  it('an upload can be cancelled', async () => {
    // Arrange
    await openSection()
    const chart = () => row('Ownership chart')
    await userEvent.upload(within(chart()).getByLabelText('Upload ownership chart'), fileOf('chart.png', 'image/png'))

    // Act
    await userEvent.click(within(chart()).getByRole('button', { name: 'Cancel upload' }))

    // Assert
    expect(within(chart()).queryByRole('progressbar')).toBeNull()
    expect(within(chart()).getByLabelText('Upload ownership chart')).toBe(document.activeElement)
    expect(within(chart()).getByRole('status').textContent).toBe('Upload cancelled')
  })

  it('a file it can’t take says why, in its row', async () => {
    // Arrange: as when the picker is set to show all files.
    const user = userEvent.setup({ applyAccept: false })
    await openSection()

    // Act
    await user.upload(
      screen.getByLabelText('Upload business bank statement'),
      fileOf('statement.docx', 'application/msword'),
    )

    // Assert
    expect(within(row('Business bank statement')).getByText('Upload a JPG, PNG or PDF')).toBeDefined()
    expect(within(row('Business bank statement')).queryByRole('progressbar')).toBeNull()
  })

  it('a removed document can be uploaded again', async () => {
    // Arrange
    await openSection(LAMBDA)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Remove fca-licence.pdf' }))

    // Assert
    expect(screen.queryByText(/^fca-licence\.pdf · /)).toBeNull()
    expect(within(row('Regulatory licence')).getByLabelText('Upload regulatory licence')).toBe(document.activeElement)
    expect(within(row('Regulatory licence')).getByRole('status').textContent).toBe('fca-licence.pdf removed')
  })

  it('says when a change couldn’t be saved', async () => {
    // Arrange
    server.use(
      http.put(api('/applications/:id/sections/documents'), () =>
        HttpResponse.json({ title: 'Unavailable', status: 503 }, { status: 503 }),
      ),
    )
    await openSection(LAMBDA)

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Remove fca-licence.pdf' }))

    // Assert
    expect(await screen.findByText('Couldn’t save your changes', undefined, { timeout: 3000 })).toBeDefined()
  })

  it('“Save and continue” with documents missing lists each one to upload', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    const summary = await screen.findByRole('alert', { name: /4 things need fixing/ })
    expect(within(summary).getByRole('link', { name: /Upload your certificate of incorporation/ })).toBeDefined()
    expect(within(summary).getByRole('link', { name: /Upload a business bank statement/ })).toBeDefined()
  })
})
