import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { seenPerson, seenSection } from '@/test/seen'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, PersonDetails, endpoints, type Application } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { PeopleSection } from './people-section'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'
import { AMARA, BEN } from '@/server/seeds/person-ids'

const server = startMockServer()

/** The section as its route shows it: whoever its drawer is open for in the address, changed by the section. */
function People({ application }: { application: Application }) {
  const [person, setPerson] = useState<string>()

  return <PeopleSection application={application} openPerson={person} onOpenPerson={setPerson} />
}

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

/** An application's People section, as seeded: Mu Trading's unless another is named. */
async function setup(id = MU) {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const { user, container } = renderApp(<People application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'People' })

  const card = (name: string) => within(screen.getByRole('article', { name }))
  const drawer = () => within(screen.getByRole('dialog', { name: /person|Edit/ }))
  const addPerson = () => user.click(screen.getByRole('button', { name: 'Add person' }))
  const openMenu = (name: string) => user.click(card(name).getByRole('button', { name: `More for ${name}` }))
  const chooseFromMenu = async (name: string, item: string) => {
    await openMenu(name)
    await user.click(await screen.findByRole('menuitem', { name: item }))
  }
  const sendBensLink = () =>
    user.click(card('Ben Adeyemi').getByRole('button', { name: 'Send ID check link to Ben Adeyemi' }))

  return { user, container, card, drawer, addPerson, openMenu, chooseFromMenu, sendBensLink }
}

describe('People', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows Mu Trading’s people as on the canvas, you first', async () => {
    // Act
    const { card } = await setup()

    // Assert
    expect(screen.getAllByRole('article').map((article) => within(article).getByRole('heading').textContent)).toEqual([
      'Andrew Mensah',
      'Kenji Mori',
      'Amara Kowalski',
      'Ben Adeyemi',
    ])
    const kenji = card('Kenji Mori')
    expect(kenji.getByRole('list', { name: 'Roles' }).textContent).toBe('DirectorOwner')
    expect(kenji.getByText('14/08/1981')).toBeDefined()
    expect(kenji.getByText('60%')).toBeDefined()
    expect(kenji.getByText('Verified')).toBeDefined()
    expect(card('Ben Adeyemi').getByText('—')).toBeDefined()
    expect(screen.getByText('100% of 100%')).toBeDefined()
    expect(
      screen.getByText('Kenji Mori 60% · Amara Kowalski 40%. Add anyone who owns or controls 25% or more.'),
    ).toBeDefined()
  })

  it('sends Ben his ID check link; it is verified once he finishes', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    const { card, sendBensLink } = await setup()

    // Act
    await sendBensLink()
    await card('Ben Adeyemi').findByText('Link sent')
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Assert
    expect(await screen.findByText('ID check link sent to ben.adeyemi@mutrading.co.uk')).toBeDefined()
    expect(await card('Ben Adeyemi').findByText('Verified', undefined, { timeout: 5_000 })).toBeDefined()
  })

  it('a failed check says why, and offers a new link', async () => {
    // Arrange
    await apiClient.send(endpoints.updateDemoSettings, { idChecks: 'fail' })
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-15T10:00:00Z') })
    await apiClient.send(endpoints.sendIdCheck, undefined, { params: { id: MU, personId: AMARA } })
    vi.setSystemTime(new Date('2026-12-15T10:00:15Z'))

    // Act
    const { card } = await setup()

    // Assert
    const amara = card('Amara Kowalski')
    expect(amara.getByText('Failed')).toBeDefined()
    expect(amara.getByText('Photo didn’t match the ID')).toBeDefined()
    expect(amara.getByRole('button', { name: 'Send new link to Amara Kowalski' })).toBeDefined()
  })

  it('warns when ownership adds up to more than 100%, and won’t move on', async () => {
    // Arrange
    const { user, drawer, chooseFromMenu } = await setup()
    await chooseFromMenu('Kenji Mori', 'Edit')
    const ownership = drawer().getByRole('spinbutton', { name: 'Ownership (%)' })
    await user.clear(ownership)
    await user.type(ownership, '70')
    await user.click(drawer().getByRole('button', { name: 'Save changes' }))
    // The page is hidden until the drawer has closed, so this waits for the card.
    await within(await screen.findByRole('article', { name: 'Kenji Mori' })).findByText('70%')

    // Act
    await user.click(screen.getByRole('button', { name: 'Save and continue' }))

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
    const { user, drawer, addPerson } = await setup()
    await addPerson()
    const form = drawer()

    // Act
    await user.click(form.getByRole('checkbox', { name: 'Director' }))
    await user.type(form.getByRole('textbox', { name: 'First name' }), 'Daniel')
    await user.type(form.getByRole('textbox', { name: 'Last name' }), 'Hale')
    await user.type(form.getByLabelText('Date of birth'), '1985-06-02')
    await user.click(form.getByRole('combobox', { name: 'Nationality' }))
    await user.click(await screen.findByRole('option', { name: 'British' }))
    await user.type(form.getByRole('textbox', { name: 'Email' }), 'daniel.hale@mutrading.co.uk')
    await user.type(form.getByRole('textbox', { name: 'Mobile' }), '7700 900817')
    await user.type(form.getByRole('textbox', { name: 'Home address' }), '14 Wharf Road, London N1 7GR')
    await user.click(form.getByRole('button', { name: 'Save person' }))

    // Assert
    const daniel = within(await screen.findByRole('article', { name: 'Daniel Hale' }))
    expect(daniel.getByText('Not sent')).toBeDefined()
    expect(daniel.getByText('02/06/1985')).toBeDefined()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('an owner is asked for their share', async () => {
    // Arrange
    const { user, drawer, addPerson } = await setup()
    await addPerson()

    // Act
    await user.click(drawer().getByRole('checkbox', { name: 'Owner (25% or more)' }))

    // Assert
    expect(drawer().getByRole('spinbutton', { name: 'Ownership (%)' })).toBeDefined()
  })

  it('offers a sole trader the roles a sole trader has: proprietor and signatory', async () => {
    // Arrange
    await apiClient.send(endpoints.saveEntityType, { business: 'sole_trader' }, await seenSection(MU, 'Entity type'))
    const { drawer, addPerson } = await setup()

    // Act
    await addPerson()

    // Assert
    const roles = within(drawer().getByRole('group', { name: 'Their role at Mu Trading' }))
    expect(roles.getAllByRole('checkbox')).toEqual([
      roles.getByRole('checkbox', { name: 'Proprietor' }),
      roles.getByRole('checkbox', { name: 'Signatory' }),
    ])
  })

  it('editing someone on what is now a sole trader keeps only the roles a sole trader has', async () => {
    // Arrange
    await apiClient.send(endpoints.saveEntityType, { business: 'sole_trader' }, await seenSection(MU, 'Entity type'))
    const { user, card, drawer, chooseFromMenu } = await setup()
    await chooseFromMenu('Amara Kowalski', 'Edit')

    // Act
    await user.click(drawer().getByRole('button', { name: 'Save changes' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    const amara = card('Amara Kowalski')
    expect(amara.getByText('Signatory')).toBeDefined()
    expect(amara.queryByText('Director')).toBeNull()
    expect(amara.queryByText('Owner')).toBeNull()
  })

  it('says what to fix when the drawer is saved empty, starting with the roles', async () => {
    // Arrange
    const { user, drawer, addPerson } = await setup()
    await addPerson()

    // Act
    await user.click(drawer().getByRole('button', { name: 'Save person' }))

    // Assert
    const form = drawer()
    expect(form.getByRole('group', { name: 'Their role at Mu Trading' })).toBe(document.activeElement)
    expect(form.getByText('Choose at least one role')).toBeDefined()
    expect(form.getByRole('textbox', { name: 'First name', description: 'Enter their first name' })).toBeDefined()
    expect(form.getByText('Enter their home address')).toBeDefined()
  })

  it('removes a person after asking', async () => {
    // Arrange
    const { user, chooseFromMenu } = await setup()

    // Act
    await chooseFromMenu('Ben Adeyemi', 'Remove')
    await user.click(
      within(await screen.findByRole('alertdialog', { name: 'Remove Ben Adeyemi?' })).getByRole('button', {
        name: 'Remove',
      }),
    )

    // Assert
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Ben Adeyemi' })).toBeNull())
  })

  describe('someone changed in another tab since the page was opened', () => {
    /** Another tab gives Ben a new last name. */
    async function renameBen() {
      const { people } = await apiClient.get(endpoints.application, undefined, { id: MU })
      const ben = PersonDetails.parse(people.find(({ id }) => id === BEN))

      await apiClient.send(endpoints.updatePerson, { ...ben, lastName: 'Cole' }, await seenPerson(MU, BEN))
    }

    it('editing them says so, and “Load latest” shows their newer details', async () => {
      // Arrange
      const { user, drawer, chooseFromMenu } = await setup()
      await chooseFromMenu('Ben Adeyemi', 'Edit')
      await renameBen()
      await user.type(drawer().getByRole('textbox', { name: 'First name' }), 'ny')
      await user.click(drawer().getByRole('button', { name: 'Save changes' }))
      const alert = await drawer().findByRole('alert')

      // Act
      await user.click(drawer().getByRole('button', { name: 'Load latest' }))

      // Assert
      expect(alert.textContent).toContain('Their details were changed somewhere else.')
      expect(await drawer().findByDisplayValue('Cole')).toBeDefined()
      expect(drawer().getByRole('textbox', { name: 'First name' })).toBe(drawer().getByDisplayValue('Ben'))
      expect(drawer().getByRole('button', { name: 'Save changes' })).toBeDefined()
    })

    it('removing them says to check first, and shows their newer details', async () => {
      // Arrange
      const { user, chooseFromMenu } = await setup()
      await renameBen()
      await chooseFromMenu('Ben Adeyemi', 'Remove')

      // Act
      await user.click(await screen.findByRole('button', { name: 'Remove' }))

      // Assert
      expect(await screen.findByText(/^Ben Adeyemi’s details were changed somewhere else\./)).toBeDefined()
      expect(await screen.findByRole('alertdialog', { name: 'Remove Ben Cole?' })).toBeDefined()
    })
  })

  it('someone removed in another tab goes from here too, once changing them is refused', async () => {
    // Arrange
    const { user, drawer, chooseFromMenu } = await setup()
    await chooseFromMenu('Ben Adeyemi', 'Edit')
    await apiClient.send(endpoints.removePerson, undefined, await seenPerson(MU, BEN))

    // Act
    await user.click(drawer().getByRole('button', { name: 'Save changes' }))

    // Assert
    await waitFor(() => expect(screen.queryByRole('article', { name: 'Ben Adeyemi' })).toBeNull())
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('your own card goes to Section 5, where you verify yourself', async () => {
    // Arrange
    const { user, card } = await setup()

    // Act
    await user.click(card('Andrew Mensah').getByRole('link', { name: 'Go to section 5' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/verify-identity`)).toBeDefined()
  })

  it('once you’re verified, your card has nothing left to do', async () => {
    // Act
    const { card } = await setup(LAMBDA)

    // Assert
    expect(card('Andrew Mensah').queryByRole('link', { name: 'Go to section 5' })).toBeNull()
  })

  it('you can be edited but not removed', async () => {
    // Arrange
    const { openMenu } = await setup()

    // Act
    await openMenu('Andrew Mensah')

    // Assert
    expect(await screen.findByRole('menuitem', { name: 'Edit' })).toBeDefined()
    expect(screen.queryByRole('menuitem', { name: 'Remove' })).toBeNull()
  })

  it('a link that can’t be sent says so', async () => {
    // Arrange
    server.use(http.post(api('/applications/:id/people/:personId/id-check'), () => unavailable('Unavailable')))
    const { card, sendBensLink } = await setup()

    // Act
    await sendBensLink()

    // Assert
    expect(await screen.findByText('We couldn’t send the link. Try again.')).toBeDefined()
    expect(card('Ben Adeyemi').getByText('Not sent')).toBeDefined()
  })
})
