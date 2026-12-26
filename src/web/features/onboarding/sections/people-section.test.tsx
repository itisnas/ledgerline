import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useState } from 'react'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints, type Application } from '@/contract'
import { Toaster } from '@/web/components/toaster'
import { reset } from '@/server/store/db'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { PeopleSection } from './people-section'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'
import { AMARA } from '@/server/seeds/person-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => {
  server.resetHandlers()
  vi.useRealTimers()
})

beforeEach(() => reset())

/** The section as its route shows it: whoever its drawer is open for in the address, changed by the section. */
function People({ application }: { application: Application }) {
  const [person, setPerson] = useState<string>()

  return <PeopleSection application={application} openPerson={person} onOpenPerson={setPerson} />
}

/** An application's People section, as seeded: Mu Trading's unless another is named. */
async function openSection(id = MU) {
  await signInAs(DEMO_EMAIL.andrew)
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const view = renderApp(
    <>
      <People application={application} />
      <Toaster />
    </>,
  )
  await screen.findByRole('heading', { level: 1, name: 'People' })

  return view
}

const card = (name: string) => screen.getByRole('article', { name })
const drawer = () => screen.getByRole('dialog', { name: /person|Edit/ })

async function openMenuItem(name: string, item: string) {
  await userEvent.click(within(card(name)).getByRole('button', { name: `More for ${name}` }))
  await userEvent.click(await screen.findByRole('menuitem', { name: item }))
}

describe('People', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await openSection()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows Mu Trading’s people as on the canvas, you first', async () => {
    // Act
    await openSection()

    // Assert
    expect(screen.getAllByRole('article').map((article) => within(article).getByRole('heading').textContent)).toEqual([
      'Andrew Mensah',
      'Kenji Mori',
      'Amara Kowalski',
      'Ben Adeyemi',
    ])
    const kenji = within(card('Kenji Mori'))
    expect(kenji.getByRole('list', { name: 'Roles' }).textContent).toBe('DirectorOwner')
    expect(kenji.getByText('14/08/1981')).toBeDefined()
    expect(kenji.getByText('60%')).toBeDefined()
    expect(kenji.getByText('Verified')).toBeDefined()
    expect(within(card('Ben Adeyemi')).getByText('—')).toBeDefined()
    expect(screen.getByText('100% of 100%')).toBeDefined()
    expect(
      screen.getByText('Kenji Mori 60% · Amara Kowalski 40%. Add anyone who owns or controls 25% or more.'),
    ).toBeDefined()
  })

  it('sends Ben his ID check link; it is verified once he finishes', { timeout: 10_000 }, async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    await openSection()

    // Act
    await userEvent.click(
      within(card('Ben Adeyemi')).getByRole('button', { name: 'Send ID check link to Ben Adeyemi' }),
    )
    await within(card('Ben Adeyemi')).findByText('Link sent')
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Assert
    expect(await screen.findByText('ID check link sent to ben.adeyemi@mutrading.co.uk')).toBeDefined()
    expect(await within(card('Ben Adeyemi')).findByText('Verified', undefined, { timeout: 5_000 })).toBeDefined()
  })

  it('a failed check says why, and offers a new link', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    await apiClient.send(endpoints.sendIdCheck, undefined, { params: { id: MU, personId: AMARA } })
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Act
    await openSection()

    // Assert
    const amara = within(card('Amara Kowalski'))
    expect(amara.getByText('Failed')).toBeDefined()
    expect(amara.getByText('Photo didn’t match the ID')).toBeDefined()
    expect(amara.getByRole('button', { name: 'Send new link to Amara Kowalski' })).toBeDefined()
  })

  it('warns when ownership adds up to more than 100%, and won’t move on', async () => {
    // Arrange
    await openSection()
    await openMenuItem('Kenji Mori', 'Edit')
    const ownership = within(drawer()).getByRole('spinbutton', { name: 'Ownership (%)' })
    await userEvent.clear(ownership)
    await userEvent.type(ownership, '70')
    await userEvent.click(within(drawer()).getByRole('button', { name: 'Save changes' }))
    await within(card('Kenji Mori')).findByText('70%')

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    expect(screen.getByText('110% of 100%')).toBeDefined()
    const warning = screen.getByText(
      'Ownership adds up to 110%. Check Kenji Mori’s and Amara Kowalski’s shares, then save.',
    )
    expect(document.activeElement).toBe(warning)
    expect(screen.queryByText(/^Page at/)).toBeNull()
  })

  it('adds a person from the drawer', async () => {
    // Arrange
    await openSection()
    await userEvent.click(screen.getByRole('button', { name: 'Add person' }))
    const form = within(drawer())

    // Act
    await userEvent.click(form.getByRole('checkbox', { name: 'Director' }))
    await userEvent.type(form.getByRole('textbox', { name: 'First name' }), 'Daniel')
    await userEvent.type(form.getByRole('textbox', { name: 'Last name' }), 'Hale')
    await userEvent.type(form.getByLabelText('Date of birth'), '1985-06-02')
    await userEvent.click(form.getByRole('combobox', { name: 'Nationality' }))
    await userEvent.click(await screen.findByRole('option', { name: 'British' }))
    await userEvent.type(form.getByRole('textbox', { name: 'Email' }), 'daniel.hale@mutrading.co.uk')
    await userEvent.type(form.getByRole('textbox', { name: 'Mobile' }), '7700 900817')
    await userEvent.type(form.getByRole('textbox', { name: 'Home address' }), '14 Wharf Road, London N1 7GR')
    await userEvent.click(form.getByRole('button', { name: 'Save person' }))

    // Assert
    const daniel = within(await screen.findByRole('article', { name: 'Daniel Hale' }))
    expect(daniel.getByText('Not sent')).toBeDefined()
    expect(daniel.getByText('02/06/1985')).toBeDefined()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('an owner is asked for their share', async () => {
    // Arrange
    await openSection()
    await userEvent.click(screen.getByRole('button', { name: 'Add person' }))

    // Act
    await userEvent.click(within(drawer()).getByRole('checkbox', { name: 'Owner (25% or more)' }))

    // Assert
    expect(within(drawer()).getByRole('spinbutton', { name: 'Ownership (%)' })).toBeDefined()
  })

  it('offers a sole trader the roles a sole trader has: proprietor and signatory', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.saveEntityType, { business: 'Sole trader' }, { params: { id: MU } })
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Add person' }))

    // Assert
    const roles = within(within(drawer()).getByRole('group', { name: 'Their role at Mu Trading' }))
    expect(roles.getAllByRole('checkbox')).toEqual([
      roles.getByRole('checkbox', { name: 'Proprietor' }),
      roles.getByRole('checkbox', { name: 'Signatory' }),
    ])
  })

  it('editing someone on what is now a sole trader keeps only the roles a sole trader has', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await apiClient.send(endpoints.saveEntityType, { business: 'Sole trader' }, { params: { id: MU } })
    await openSection()
    await openMenuItem('Amara Kowalski', 'Edit')

    // Act
    await userEvent.click(within(drawer()).getByRole('button', { name: 'Save changes' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const amara = within(card('Amara Kowalski'))
    expect(amara.getByText('Signatory')).toBeDefined()
    expect(amara.queryByText('Director')).toBeNull()
    expect(amara.queryByText('Owner')).toBeNull()
  })

  it('says what to fix when the drawer is saved empty, starting with the roles', async () => {
    // Arrange
    await openSection()
    await userEvent.click(screen.getByRole('button', { name: 'Add person' }))

    // Act
    await userEvent.click(within(drawer()).getByRole('button', { name: 'Save person' }))

    // Assert
    const form = within(drawer())
    expect(form.getByRole('group', { name: 'Their role at Mu Trading' })).toBe(document.activeElement)
    expect(form.getByText('Choose at least one role')).toBeDefined()
    expect(form.getByRole('textbox', { name: 'First name', description: 'Enter their first name' })).toBeDefined()
    expect(form.getByText('Enter their home address')).toBeDefined()
  })

  it('removes a person after asking', async () => {
    // Arrange
    await openSection()

    // Act
    await openMenuItem('Ben Adeyemi', 'Remove')
    await userEvent.click(
      within(await screen.findByRole('alertdialog', { name: 'Remove Ben Adeyemi?' })).getByRole('button', {
        name: 'Remove',
      }),
    )

    // Assert
    await vi.waitFor(() => expect(screen.queryByRole('article', { name: 'Ben Adeyemi' })).toBeNull())
  })

  it('your own card goes to Section 5, where you verify yourself', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(within(card('Andrew Mensah')).getByRole('link', { name: 'Go to section 5' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/verify-identity`)).toBeDefined()
  })

  it('once you’re verified, your card has nothing left to do', async () => {
    // Act
    await openSection(LAMBDA)

    // Assert
    expect(within(card('Andrew Mensah')).queryByRole('link', { name: 'Go to section 5' })).toBeNull()
  })

  it('you can be edited but not removed', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(within(card('Andrew Mensah')).getByRole('button', { name: 'More for Andrew Mensah' }))

    // Assert
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeDefined()
    expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull()
  })

  it('a link that can’t be sent says so', async () => {
    // Arrange
    server.use(
      http.post(api('/applications/:id/people/:personId/id-check'), () =>
        HttpResponse.json({ title: 'Unavailable', status: 503 }, { status: 503 }),
      ),
    )
    await openSection()

    // Act
    await userEvent.click(
      within(card('Ben Adeyemi')).getByRole('button', { name: 'Send ID check link to Ben Adeyemi' }),
    )

    // Assert
    expect(await screen.findByText('We couldn’t send the link. Try again.')).toBeDefined()
    expect(within(card('Ben Adeyemi')).getByText('Not sent')).toBeDefined()
  })
})
