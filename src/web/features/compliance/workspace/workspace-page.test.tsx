import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { setupServer } from 'msw/node'
import { toast } from 'sonner'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { reset } from '@/server/store/db'
import { allApplications } from '@/server/store/applications'
import { storeResubmission, storeScreening } from '@/server/store/reviews'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { Toaster } from '@/web/components/toaster'
import { WorkspacePage } from './workspace-page'
import type { WorkspaceSection } from './review-sections'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => {
  server.resetHandlers()
  // Toasts live outside the page, so one test's would still show in the next.
  toast.dismiss()
})
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.nadia)
})

const renderCase = (appId = 'kappa', section: WorkspaceSection = 'company') =>
  renderApp(<WorkspacePage appId={appId} section={section} />)

const fields = async () => within(await screen.findByRole('list', { name: 'Fields' }))
const checkOf = async (label: string) => within(await screen.findByRole('group', { name: `Check ${label}` }))

/** Something a test waits for, and the call that says it happened. */
function signal() {
  let resolve = () => {}
  const promise = new Promise<void>((done) => {
    resolve = done
  })

  return { promise, resolve }
}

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
        <WorkspacePage appId="kappa" section="company" />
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
    // Arrange: Website's save goes through once Phone's has been sent; Phone's never answers.
    const phoneSent = signal()
    const websiteSaved = signal()
    server.use(
      http.post(api('/compliance/applications/:id/checks'), async ({ request }) => {
        const body = await request.clone().json()
        if (JSON.stringify(body).includes('"phone"')) {
          phoneSent.resolve()
          return new Promise<never>(() => {})
        }
        await phoneSent.promise
        setTimeout(websiteSaved.resolve, 50) // once the workspace has the server's answer
      }),
    )
    renderCase()
    const website = await checkOf('Website')
    const phone = await checkOf('Phone')

    // Act
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))
    await userEvent.click(phone.getByRole('button', { name: 'Verify' }))

    // Assert
    await websiteSaved.promise
    expect(website.getByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
    expect(phone.getByRole('button', { name: 'Verify', pressed: true })).toBeTruthy()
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

describe('Screening', () => {
  const nav = async () => within(await screen.findByRole('navigation', { name: 'Review sections' }))
  const results = async () => within(await screen.findByRole('list', { name: 'Screening results' }))

  /** Opens Kappa's PEP hit, as a reviewer would from Screening. */
  async function openHit() {
    renderCase('kappa', 'screening')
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
    renderCase('kappa', 'screening')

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

describe('Risk assessment', () => {
  it('shows the automatic rating, its score and the factors that made it', async () => {
    // Act
    renderCase('kappa', 'risk')

    // Assert
    const factors = within(await screen.findByRole('table', { name: 'Risk factors' }))
    expect(factors.getByRole('row', { name: 'Screening 1 open PEP hit +18' })).toBeTruthy()
    expect(screen.getByText('Score 46 of 100')).toBeTruthy()
    expect(
      screen.getByText(
        'Medium because the open PEP hit adds 18. Resolving it as a false positive brings the score to 28, Low.',
      ),
    ).toBeTruthy()
  })

  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = renderCase('kappa', 'risk')
    await screen.findByRole('table', { name: 'Risk factors' })

    // Act, Assert
    await expectNoAxeViolations(container)
  })

  it('lets a lead override the rating with a reason', async () => {
    // Arrange
    renderCase('kappa', 'risk')
    await userEvent.click(await screen.findByRole('button', { name: 'Override rating…' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'High' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Reason' }), 'Cash-heavy customers.')
    await userEvent.click(screen.getByRole('button', { name: 'Save override' }))

    // Assert
    expect(await screen.findByText('High risk')).toBeTruthy()
    expect(await screen.findByText(/Nadia Karim set it to High: Cash-heavy customers\./)).toBeTruthy()
  })

  it('asks for a reason before overriding', async () => {
    // Arrange
    renderCase('kappa', 'risk')
    await userEvent.click(await screen.findByRole('button', { name: 'Override rating…' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save override' }))

    // Assert
    expect(await screen.findByText('Say why you’re changing the rating.')).toBeTruthy()
  })

  it('offers an analyst no override: only leads change the rating', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)

    // Act
    renderCase('rho', 'risk')

    // Assert
    await screen.findByRole('table', { name: 'Risk factors' })
    expect(screen.queryByRole('button', { name: 'Override rating…' })).toBeNull()
  })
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

  it('says a true sanctions match blocks approval', async () => {
    // Arrange
    storeScreening('kappa', {
      ranAt: '2026-12-08T09:00:00Z',
      hits: [
        {
          id: 'kappa-sanctions',
          list: 'Sanctions',
          personId: 'andrew',
          similarity: 97,
          profile: { name: 'Andrew Mensah', born: '1979', nationality: 'British', position: 'Director' },
          resolution: { verdict: 'True match', note: 'Same person.', by: 'Nadia Karim', at: '2026-12-14T10:00:00Z' },
        },
      ],
    })

    // Act
    renderCase()

    // Assert
    expect((await hint()).getByText('A true sanctions match blocks approval.')).toBeTruthy()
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
    const lambda = allApplications().find((application) => application.id === 'lambda')
    if (!lambda) throw new Error('No Lambda Pay seeded')
    storeResubmission(lambda, '2026-12-15T10:00:00Z')

    // Act
    renderCase('lambda', 'documents')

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
    expect(await screen.findByText('6 fields · 1 changed')).toBeTruthy()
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
