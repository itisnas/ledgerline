import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { toast } from '@/web/lib/toast'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type ResolveHitRequest } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { allApplications } from '@/server/store/applications'
import { storeResubmission } from '@/server/store/reviews'
import { expectNoAxeViolations } from '@/test/a11y'
import { everyFieldVerified, finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { Toaster } from '@/web/components/toaster'
import { WorkspacePage } from './workspace-page'
import type { WorkspaceSection } from './review-sections'
import { KAPPA, LAMBDA } from '@/server/seeds/entity-ids'

const server = startMockServer()

afterEach(() => {
  // Toasts live outside the page, so one test's would still show in the next.
  toast.dismiss()
})
beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

/** The page as its route shows it: the open sheet in the address, changed by the page. */
function Workspace({ appId, section }: { appId: string; section: WorkspaceSection }) {
  const [sheet, setSheet] = useState<string>()

  return <WorkspacePage appId={appId} section={section} sheet={sheet} onSheet={setSheet} />
}

const renderCase = (appId = KAPPA, section: WorkspaceSection = 'company') =>
  renderApp(<Workspace appId={appId} section={section} />)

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

describe('Risk assessment', () => {
  it('shows the automatic rating, its score and the factors that made it', async () => {
    // Act
    renderCase(KAPPA, 'risk')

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
    const { container } = renderCase(KAPPA, 'risk')
    await screen.findByRole('table', { name: 'Risk factors' })

    // Act, Assert
    await expectNoAxeViolations(container)
  })

  it('lets a lead override the rating with a reason', async () => {
    // Arrange
    renderCase(KAPPA, 'risk')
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
    renderCase(KAPPA, 'risk')
    await userEvent.click(await screen.findByRole('button', { name: 'Override rating…' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save override' }))

    // Assert
    expect(await screen.findByText('Say why you’re changing the rating.')).toBeTruthy()
  })

  it('locks the override once the case has an approval, and says why', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'sigma' } })
    await finishReview('sigma')
    await apiClient.send(endpoints.approveApplication, { note: 'All checked.' }, { params: { id: 'sigma' } })
    await signInAs(DEMO_EMAIL.nadia)

    // Act
    renderCase('sigma', 'risk')

    // Assert
    const override = await screen.findByRole('button', {
      name: 'Override rating…',
      description: 'The rating can’t change once the case has an approval.',
    })
    expect(override.getAttribute('aria-disabled')).toBe('true')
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

describe('Approve', () => {
  const FALSE_POSITIVE: ResolveHitRequest = { verdict: 'False positive', note: 'A different person.' }
  const NOTE = 'Address confirmed with the lease. Hit is a different person.'

  /** Opens the Approve dialog on Kappa with nothing left, as Nadia would from the decision bar. */
  async function openApprove() {
    await finishReview(KAPPA)
    renderCase()
    await userEvent.click(await screen.findByRole('button', { name: 'Approve' }))

    return within(await screen.findByRole('dialog', { name: 'Approve Kappa Logistics?' }))
  }

  it('is off while anything is left to verify or resolve', async () => {
    // Act
    renderCase()

    // Assert
    const bar = within(await screen.findByRole('region', { name: 'Decision' }))
    expect(bar.getByRole('button', { name: 'Approve' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('says what was checked before asking for a decision note (canvas CmpWorkspace)', async () => {
    // Act
    const dialog = await openApprove()

    // Assert
    expect(dialog.getByText('All 7 sections verified')).toBeTruthy()
    expect(dialog.getByText('1 hit resolved')).toBeTruthy()
    expect(dialog.getByText('Low risk')).toBeTruthy()
    expect(dialog.getByText(/Kappa Logistics moves to Approved, then Active with its accounts/)).toBeTruthy()
  })

  it('has no accessibility violations, the dialog open', async () => {
    // Act
    await openApprove()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Approve Kappa Logistics?' }))
  })

  it('asks for a decision note', async () => {
    // Arrange
    const dialog = await openApprove()

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    expect(await dialog.findByText('Write a decision note.')).toBeTruthy()
  })

  it('approves: the case is Approved, with no decision left to make', async () => {
    // Arrange
    const dialog = await openApprove()
    await userEvent.type(dialog.getByRole('textbox', { name: /Decision note/ }), NOTE)

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    expect(await screen.findByText('Approved')).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Approve Kappa Logistics?' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull()
  })

  /** Kappa with nothing left but Website, whose save waits until released, as Nadia sees it. */
  async function holdLastCheck() {
    const { application } = await apiClient.get(endpoints.complianceCase, undefined, { id: KAPPA })
    const allButWebsite = everyFieldVerified(application).filter((check) => check.field !== 'website')
    await apiClient.send(endpoints.checkFields, { checks: allButWebsite }, { params: { id: KAPPA } })
    await apiClient.send(endpoints.resolveHit, FALSE_POSITIVE, { params: { id: `${KAPPA}-pep` } })
    const release = signal()
    server.use(
      http.post(api('/compliance/applications/:id/checks'), async () => {
        await release.promise
      }),
    )
    renderCase()

    return { website: await checkOf('Website'), release }
  }

  const approveButton = () =>
    within(screen.getByRole('region', { name: 'Decision' })).getByRole('button', { name: 'Approve' })

  it('stays off while the last checks are saving, so the approval never reaches the server before them', async () => {
    // Arrange
    const { website } = await holdLastCheck()

    // Act
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))

    // Assert
    expect(approveButton().getAttribute('aria-disabled')).toBe('true')
  })

  it('comes on once the server has saved them', async () => {
    // Arrange
    const { website, release } = await holdLastCheck()
    await userEvent.click(website.getByRole('button', { name: 'Verify' }))

    // Act: the server answers.
    release.resolve()

    // Assert
    await waitFor(() => expect(approveButton().getAttribute('aria-disabled')).toBeNull())
  })

  it('asks for two approvals on a High risk case, the second from a lead who didn’t give the first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'sigma' } })
    await finishReview('sigma')
    renderCase('sigma')
    await userEvent.click(await screen.findByRole('button', { name: 'Approve (1 of 2)' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Approve Sigma Remit?' }))
    await userEvent.type(dialog.getByRole('textbox', { name: /Decision note/ }), 'Licence and volumes verified.')

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    const bar = within(await screen.findByRole('region', { name: 'Decision' }))
    expect(await bar.findByText('Owen Price approved. Waiting for a lead’s second approval.')).toBeTruthy()
    expect(bar.getByRole('button', { name: 'Approve (2 of 2)' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('lets anyone else give the second approval once a lead has given the first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'sigma' } })
    await finishReview('sigma')
    renderCase('sigma')
    await userEvent.click(await screen.findByRole('button', { name: 'Approve (1 of 2)' }))
    const dialog = within(await screen.findByRole('dialog', { name: 'Approve Sigma Remit?' }))
    await userEvent.type(dialog.getByRole('textbox', { name: /Decision note/ }), 'Licence and volumes verified.')

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    const bar = within(await screen.findByRole('region', { name: 'Decision' }))
    expect(await bar.findByText('Nadia Karim approved. Waiting for a second approval.')).toBeTruthy()
  })
})

describe('Reject', () => {
  /** Opens the Reject dialog on Kappa, as Nadia would from the decision bar. */
  async function openReject() {
    renderCase()
    await userEvent.click(await screen.findByRole('button', { name: 'Reject…' }))

    return within(await screen.findByRole('dialog', { name: 'Reject Kappa Logistics?' }))
  }

  it('warns that rejection is final, and asks for a reason, the client’s explanation and a note', async () => {
    // Act
    const dialog = await openReject()

    // Assert
    expect(dialog.getByText('Rejection is final. The client can’t resubmit this application.')).toBeTruthy()
    const reasons = within(dialog.getByRole('radiogroup', { name: 'Reason' }))
    expect(reasons.getAllByRole('radio')).toHaveLength(5)
    expect(reasons.getByRole('radio', { name: 'Prohibited business' })).toBeTruthy()
    expect(dialog.getByRole('textbox', { name: 'Explanation for the client' })).toBeTruthy()
    expect(dialog.getByRole('textbox', { name: 'Internal note' })).toBeTruthy()
  })

  it('has no accessibility violations, the dialog open', async () => {
    // Act
    await openReject()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Reject Kappa Logistics?' }))
  })

  it('asks for every answer before rejecting', async () => {
    // Arrange
    const dialog = await openReject()

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Reject application' }))

    // Assert
    expect(await dialog.findByText('Choose a reason.')).toBeTruthy()
    expect(dialog.getByText('Explain the decision to the client.')).toBeTruthy()
    expect(dialog.getByText('Write an internal note.')).toBeTruthy()
  })

  it('rejects: the case is Rejected, with no decision left to make', async () => {
    // Arrange
    const dialog = await openReject()
    await userEvent.click(dialog.getByRole('radio', { name: 'Source of funds' }))
    await userEvent.type(
      dialog.getByRole('textbox', { name: 'Explanation for the client' }),
      'We couldn’t verify the source of funds for the volumes you expect.',
    )
    await userEvent.type(dialog.getByRole('textbox', { name: 'Internal note' }), 'Statement doesn’t support it.')

    // Act
    await userEvent.click(dialog.getByRole('button', { name: 'Reject application' }))

    // Assert
    expect(await screen.findByText('Rejected')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull()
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
