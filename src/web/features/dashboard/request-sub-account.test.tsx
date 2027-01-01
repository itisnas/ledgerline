import { screen, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it, onTestFinished } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { ACME, BETA, THETA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { EntitiesPanel } from './entities-panel'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

function setup() {
  const { user } = renderApp(<EntitiesPanel />)

  const openDialog = async () => {
    await screen.findByRole('table', { name: 'Your entities' })
    await user.click(screen.getByRole('button', { name: 'New sub-account' }))

    const dialog = within(await screen.findByRole('dialog', { name: 'Request a sub-account' }))
    // The form's code comes apart from the page's.
    await dialog.findByRole('button', { name: 'Send request' })

    return dialog
  }
  type OpenDialog = Awaited<ReturnType<typeof openDialog>>

  const choose = async (dialog: OpenDialog, field: string, option: string) => {
    await user.click(dialog.getByRole('combobox', { name: field }))
    await user.click(await screen.findByRole('option', { name: option }))
  }
  const fillIn = async (dialog: OpenDialog) => {
    await choose(dialog, 'Parent entity', 'Beta Industries')
    await user.type(dialog.getByRole('textbox', { name: 'Sub-account name' }), 'Beta Treasury')
    await choose(dialog, 'Purpose', 'Treasury')
  }
  const send = (dialog: OpenDialog) => user.click(dialog.getByRole('button', { name: 'Send request' }))

  return { user, openDialog, choose, fillIn, send }
}

describe('New sub-account (canvas GlobalDash, dialog)', () => {
  it('sends the request, and it waits as Pending under its parent', async () => {
    // Arrange
    const { openDialog, choose, fillIn, send } = setup()
    const dialog = await openDialog()
    await fillIn(dialog)
    await choose(dialog, 'Default currency', 'EUR · Euro')

    // Act
    await send(dialog)

    // Assert
    const row = await screen.findByRole('row', { name: /^Beta Treasury/ })
    expect(within(row).getByText('Pending')).toBeDefined()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(await screen.findByText('Beta Treasury requested')).toBeDefined()
    expect(await apiClient.get(endpoints.subAccountRequests)).toContainEqual(
      expect.objectContaining({ entityId: BETA, name: 'Beta Treasury', purpose: 'Treasury', currency: 'EUR' }),
    )
  })

  it('offers only live, top-level entities you administer as the parent', async () => {
    // Arrange
    const { user, openDialog } = setup()
    const dialog = await openDialog()

    // Act
    await user.click(dialog.getByRole('combobox', { name: 'Parent entity' }))

    // Assert
    await screen.findByRole('option', { name: 'Acme Corp' })
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Acme Corp',
      'Beta Industries',
      'Theta Group',
    ])
  })

  it('says where the request will wait once a parent is chosen', async () => {
    // Arrange
    const { openDialog, choose } = setup()
    const dialog = await openDialog()

    // Act
    await choose(dialog, 'Parent entity', 'Beta Industries')

    // Assert
    expect(dialog.getByText(/It shows as Pending under Beta Industries until then\./)).toBeDefined()
  })

  it('asks for what’s missing before sending', async () => {
    // Arrange
    const { openDialog, send } = setup()
    const dialog = await openDialog()

    // Act
    await send(dialog)

    // Assert
    expect(await dialog.findByText('Choose the parent entity')).toBeDefined()
    expect(dialog.getByText('Enter a name for the sub-account')).toBeDefined()
    expect(dialog.getByText('Choose what it’s for')).toBeDefined()
    expect(dialog.getByRole('combobox', { name: 'Default currency' }).textContent).toMatch(/^GBP · Pound sterling/)
  })

  it('sent again after its answer was lost, the request is recorded once', async () => {
    // Arrange: the first send reaches the server and is saved, but its answer never arrives.
    server.use(
      http.post(
        api('/entities/:id/sub-accounts'),
        async ({ request }) => {
          await fetch(request)

          return unavailable('The connection dropped')
        },
        { once: true },
      ),
    )
    const { openDialog, fillIn, send } = setup()
    const dialog = await openDialog()
    await fillIn(dialog)
    await send(dialog)
    await screen.findByText('We couldn’t send the request. Try again.')

    // Act
    await send(dialog)

    // Assert
    await screen.findByRole('row', { name: /^Beta Treasury/ })
    expect(screen.getAllByRole('row', { name: /^Beta Treasury/ })).toHaveLength(1)
  })

  it('clicked again as the dialog fades out, it asks for only one', async () => {
    // Arrange: a fade that never ends, as jsdom has no animations of its own.
    const fading = { finished: new Promise(() => {}) }
    Object.assign(Element.prototype, { getAnimations: () => [fading] })
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, 'getAnimations'))
    const { user, openDialog, fillIn } = setup()
    const dialog = await openDialog()
    await fillIn(dialog)
    const button = dialog.getByRole('button', { name: 'Send request' })
    await user.click(button)
    await screen.findByText('Beta Treasury requested')

    // Act
    await user.click(button)

    // Assert
    await delay(500) // longer than the mock API takes to answer
    const sent = (await apiClient.get(endpoints.subAccountRequests)).filter(({ name }) => name === 'Beta Treasury')
    expect(sent).toHaveLength(1)
  })

  it('is disabled when the entities can’t be loaded, saying why', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => unavailable('Service unavailable')))

    // Act
    setup()

    // Assert
    const button = await screen.findByRole('button', {
      name: 'New sub-account',
      description: 'We couldn’t load your entities.',
    })
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('is disabled with no entity to put one under, saying why', async () => {
    // Arrange
    for (const entityId of [ACME, BETA, THETA]) {
      await apiClient.send(endpoints.updateDemoSettings, { role: { entityId, role: 'Viewer' } })
    }

    // Act
    setup()
    await screen.findByRole('table', { name: 'Your entities' })

    // Assert
    const button = screen.getByRole('button', {
      name: 'New sub-account',
      description: 'You need to be an Administrator of a live entity.',
    })
    expect(button.getAttribute('aria-disabled')).toBe('true')
  })

  it('has no accessibility violations', async () => {
    // Arrange
    const { openDialog } = setup()

    // Act
    await openDialog()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog'))
  })
})
