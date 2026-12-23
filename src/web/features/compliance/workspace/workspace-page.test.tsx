import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { reset } from '@/server/store/db'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { Toaster } from '@/web/components/toaster'
import { WorkspacePage } from './workspace-page'
import type { WorkspaceSection } from './review-sections'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.nadia)
})

const renderCase = (appId = 'kappa', section: WorkspaceSection = 'company') =>
  renderApp(<WorkspacePage appId={appId} section={section} />)

const fields = async () => within(await screen.findByRole('list', { name: 'Fields' }))
const checkOf = async (label: string) => within(await screen.findByRole('group', { name: `Check ${label}` }))

describe('Review workspace', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderCase()
    await fields()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('heads the case with its reference, risk, status and reviewer', async () => {
    // Act
    renderCase()

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })).toBeTruthy()
    const header = within(screen.getByRole('complementary', { name: 'Application' }))
    expect(header.getByText('APP-2026-0431')).toBeTruthy()
    expect(header.getByText('Medium risk')).toBeTruthy()
    expect(header.getByText('Nadia Karim (you)')).toBeTruthy()
  })

  it('lists the client’s sections with where the review is with each', async () => {
    // Act
    renderCase()

    // Assert
    const nav = within(await screen.findByRole('navigation', { name: 'Review sections' }))
    expect(nav.getByRole('link', { name: /Company details/ }).textContent).toContain('Needs information')
    expect(nav.getByRole('link', { name: /Business profile/ }).textContent).toContain('Verified')
    expect(nav.getByRole('link', { name: /Declarations/ }).textContent).toContain('Not reviewed')
    expect(nav.getByRole('link', { name: /Company details/ }).getAttribute('aria-current')).toBe('page')
  })

  it('shows each field’s check, and the message a flag sends', async () => {
    // Act
    renderCase()

    // Assert
    expect((await checkOf('Legal name')).getByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
    expect((await checkOf('Registered address')).getByRole('button', { name: 'Flag', pressed: true })).toBeTruthy()
    expect((await fields()).getByText(/doesn’t match Companies House \(Unit 3\)/)).toBeTruthy()
  })

  it('verifies a field', async () => {
    // Arrange
    renderCase()
    const website = await checkOf('Website')

    // Act
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(await website.findByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
  })

  it('says so when a check can’t be saved, and leaves the field unchecked', async () => {
    // Arrange
    server.use(http.post(api('/compliance/applications/:id/checks'), () => unavailable('Service unavailable')))
    renderApp(
      <>
        <WorkspacePage appId="kappa" section="company" />
        <Toaster />
      </>,
    )
    const website = await checkOf('Website')

    // Act
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(await screen.findByText('We couldn’t save that check. Try again.')).toBeTruthy()
    expect(website.queryByRole('button', { pressed: true })).toBeNull()
  })

  it('flags a field with a message to the client', async () => {
    // Arrange
    renderCase()
    await userEvent.click((await checkOf('Website')).getByRole('button', { name: 'Flag' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Flag Website' }))

    // Act
    await userEvent.type(dialog.getByRole('textbox', { name: 'Message to the client' }), 'Please check the address.')
    await userEvent.click(dialog.getByRole('button', { name: 'Flag' }))

    // Assert
    expect(await (await fields()).findByText('Please check the address.')).toBeTruthy()
    expect((await checkOf('Website')).getByRole('button', { name: 'Flag', pressed: true })).toBeTruthy()
  })

  it('asks for the message before flagging', async () => {
    // Arrange
    renderCase()
    await userEvent.click((await checkOf('Website')).getByRole('button', { name: 'Flag' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Flag Website' }))

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Flag' }))

    // Assert
    expect(await dialog.findByText('Say what the client needs to do.')).toBeTruthy()
  })

  it('lets anyone read an unclaimed case, and claim it to check it', async () => {
    // Act
    renderCase('omicron')

    // Assert
    expect(
      await screen.findByText('Unassigned. You can read it now; claim it to verify, flag and decide.'),
    ).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Claim' })).toBeTruthy()
    expect((await checkOf('Legal name')).getByRole('button', { name: 'Verify' }).getAttribute('aria-disabled')).toBe(
      'true',
    )
  })

  it('claims an unclaimed case, so its fields can be checked', async () => {
    // Arrange
    renderCase('omicron')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Claim' }))

    // Assert
    const legalName = await checkOf('Legal name')
    expect(await legalName.findByRole('button', { name: 'Verify' })).toBeTruthy()
    expect(legalName.getByRole('button', { name: 'Verify' }).getAttribute('aria-disabled')).toBeNull()
    expect(screen.getByRole('complementary', { name: 'Application' }).textContent).toContain('Nadia Karim (you)')
  })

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
})
