import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { KAPPA, LAMBDA } from '@/server/seeds/entity-ids'
import { allApplications } from '@/server/store/applications'
import { storeResubmission } from '@/server/store/reviews'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { checkOf, fields, renderCase, Workspace } from '@/test/render-case'
import { signal } from '@/test/signal'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { Toaster } from '@/web/components/toaster'
import { toast } from '@/web/lib/toast'
import type { WorkspaceSection } from '../review-sections'

const server = startMockServer()

afterEach(() => {
  // Toasts live outside the page, so one test's would still show in the next.
  toast.dismiss()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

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

  it.each<[string, WorkspaceSection, string]>([
    ['Country of incorporation', 'company', 'United Kingdom'],
    ['Trading address', 'company', 'Same as registered address'],
    ['Currencies', 'profile', 'GBP'],
    ['Payment purposes', 'profile', 'Paying suppliers and Receiving customer payments'],
    ['Home address', 'people', '27 Elgin Crescent, London W11 2JD'],
  ])('shows the client’s answer to %s, to verify or flag', async (label, section, answer) => {
    // Act
    renderCase(KAPPA, section)

    // Assert
    const row = within((await fields()).getByRole('listitem', { name: label }))
    expect(row.getByText(answer)).toBeTruthy()
    expect(row.getByRole('group', { name: `Check ${label}` })).toBeTruthy()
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

  it('shows a verify at once, before the server has answered', async () => {
    // Arrange
    server.use(http.post(api('/compliance/applications/:id/checks'), () => new Promise<never>(() => {})))
    renderCase()
    const website = await checkOf('Website')

    // Act
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(await website.findByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
  })

  it('shows a flag and its message at once, before the server has answered', async () => {
    // Arrange
    server.use(http.post(api('/compliance/applications/:id/checks'), () => new Promise<never>(() => {})))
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

  // It sits over the next rows: were focus to leave it open, the keyboard would act on controls it hides.
  it('keeps focus in the flag’s form while it is open', async () => {
    // Arrange
    const user = userEvent.setup()
    renderCase()
    await user.click((await checkOf('Website')).getByRole('button', { name: 'Flag' }))
    const dialog = await screen.findByRole('dialog', { name: 'Flag Website' })

    // Act: past the message, Cancel and Flag
    await user.tab()
    await user.tab()
    await user.tab()

    // Assert
    expect(dialog.contains(document.activeElement)).toBe(true)
  })

  it('when one check is refused while another is saving, takes back only the refused one', async () => {
    // Arrange: Website's save fails, but only once Phone's has been sent; Phone's never answers.
    const phoneSent = signal()
    server.use(
      http.post(api('/compliance/applications/:id/checks'), async ({ request }) => {
        const body = await request.clone().json()
        if (JSON.stringify(body).includes('"phone"')) {
          phoneSent.resolve()
          return new Promise<never>(() => {})
        }
        await phoneSent.promise
        return unavailable('Service unavailable')
      }),
    )
    renderApp(
      <>
        <Workspace appId={KAPPA} section="company" />
        <Toaster />
      </>,
    )
    const website = await checkOf('Website')
    const phone = await checkOf('Phone')

    // Act
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))
    await userEvent.click(phone.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(await screen.findByText('We couldn’t save that check. Try again.')).toBeTruthy()
    expect(website.queryByRole('button', { pressed: true })).toBeNull()
    expect(phone.getByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
  })

  it('when one check is saved while another is saving, keeps showing both', async () => {
    // Arrange: Website's save goes through once Phone's has been sent; Phone's never answers; the address's is refused.
    const phoneSent = signal()
    server.use(
      http.post(api('/compliance/applications/:id/checks'), async ({ request }) => {
        const body = await request.clone().json()
        if (JSON.stringify(body).includes('"phone"')) {
          phoneSent.resolve()
          return new Promise<never>(() => {})
        }
        if (JSON.stringify(body).includes('"registeredAddress"')) return unavailable('Service unavailable')
        await phoneSent.promise
      }),
    )
    renderApp(
      <>
        <Workspace appId={KAPPA} section="company" />
        <Toaster />
      </>,
    )
    const website = await checkOf('Website')
    const phone = await checkOf('Phone')
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))
    await userEvent.click(phone.getByRole('button', { name: 'Verify' }))
    await waitFor(async () => {
      const { checks } = await apiClient.get(endpoints.complianceCase, undefined, { id: KAPPA })
      expect(checks.map((check) => check.field)).toContain('website')
    })

    // Act: a check sent after Website's was saved, so its refusal shows once the workspace has Website's answer.
    await userEvent.click((await checkOf('Registered address')).getByRole('button', { name: 'Verify' }))

    // Assert
    await screen.findByText('We couldn’t save that check. Try again.')
    expect(website.getByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
    expect(phone.getByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
  })

  it('says so when a check can’t be saved, and leaves the field unchecked', async () => {
    // Arrange
    server.use(http.post(api('/compliance/applications/:id/checks'), () => unavailable('Service unavailable')))
    renderApp(
      <>
        <Workspace appId={KAPPA} section="company" />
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
})

describe('A resubmitted case', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.owen)
  })

  it('says when the client resubmitted and how many fields changed', async () => {
    // Act
    renderCase('rho', 'profile')

    // Assert
    expect(
      await screen.findByText(
        'Resubmitted 14/12/26 at 16:20. 1 field changed since your last review; the old value is struck through.',
      ),
    ).toBeTruthy()
  })

  it('says so when the client resubmitted without changing anything', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    const lambda = allApplications().find((application) => application.id === LAMBDA)
    if (!lambda) throw new Error('No Lambda Pay seeded')
    storeResubmission(lambda, '2026-12-15T10:00:00Z')

    // Act
    renderCase(LAMBDA, 'documents')

    // Assert
    expect(
      await screen.findByText('Resubmitted 15/12/26 at 10:00. Nothing changed since your last review.'),
    ).toBeTruthy()
  })

  it('tags the section the client changed', async () => {
    // Act
    renderCase('rho', 'profile')

    // Assert
    const nav = within(await screen.findByRole('navigation', { name: 'Review sections' }))
    expect(nav.getByRole('link', { name: /Business profile/ }).textContent).toContain('Changed')
    expect(nav.getByRole('link', { name: /Company details/ }).textContent).not.toContain('Changed')
  })

  it('shows the changed field’s new value beside the old one, struck through', async () => {
    // Act
    renderCase('rho', 'profile')

    // Assert
    expect(await screen.findByText('8 fields · 1 changed')).toBeTruthy()
    const volume = within((await fields()).getByRole('listitem', { name: 'Expected monthly volume' }))
    expect(volume.getByText('£500k–2m')).toBeTruthy()
    // A screen reader hears the struck-through value as what it was before.
    expect(volume.getByText((_, element) => element?.textContent === 'Previously: £100k–500k')).toBeTruthy()
    expect(volume.getByText('Changed in the resubmission')).toBeTruthy()
  })

  it('asks for the changed field to be verified before deciding', async () => {
    // Act
    renderCase('rho', 'profile')

    // Assert
    const bar = within(await screen.findByRole('region', { name: 'Decision' }))
    expect(bar.getByText('Verify the changed field in Business profile to decide.')).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    // Act
    const { container } = renderCase('rho', 'profile')
    await fields()

    // Assert
    await expectNoAxeViolations(container)
  })
})
