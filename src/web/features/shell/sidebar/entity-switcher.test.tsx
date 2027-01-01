import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { TooltipProvider } from '@/web/components/tooltip'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { submitMu } from '@/test/finish-mu'
import { signInAs } from '@/test/session'
import { ACME, BETA, LAMBDA, NU } from '@/server/seeds/entity-ids'
import { Sidebar } from './sidebar'
import type { ShellEntity } from '../static-shell'

const server = startMockServer()

const acme: ShellEntity = { id: ACME, name: 'Acme Corp', role: 'administrator' }

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

/** Acme's sidebar, with the switcher closed. */
function setup({ rail = false } = {}) {
  const { user } = renderApp(
    <TooltipProvider>
      <Sidebar entityId={acme.id} card={{ name: acme.name, caption: 'Administrator' }} rail={rail} />
    </TooltipProvider>,
  )

  const pressCard = async () => user.click(await screen.findByRole('button', { name: /switch entity$/ }))
  /** Opens it, and waits for the entities. */
  const openSwitcher = async () => {
    await pressCard()
    const switcher = await screen.findByRole('dialog', { name: 'Switch entity' })
    await within(switcher).findByRole('list', { name: 'Live' })

    return switcher
  }
  const linksIn = (group: string) => within(screen.getByRole('list', { name: group })).getAllByRole('link')
  const search = (text: string) => user.type(screen.getByRole('searchbox', { name: 'Search entities' }), text)

  return { user, pressCard, openSwitcher, linksIn, search }
}

describe('Entity switcher', () => {
  // Label in Name (WCAG 2.5.3): the card's words come first; the tile's initial is drawn, not text.
  it('is named by the words its card shows, then what it does', async () => {
    // Act
    setup()

    // Assert
    const card = await screen.findByRole('button', { name: 'Acme Corp, Administrator, switch entity' })
    expect(card.textContent).toBe('Acme Corp Administrator')
  })

  it('has no accessibility violations', async () => {
    // Arrange
    const { openSwitcher } = setup()

    // Act
    const switcher = await openSwitcher()

    // Assert
    await expectNoAxeViolations(switcher)
  })

  it('groups the entities: live with sub-accounts under their parent, then onboarding, then inactive', async () => {
    // Arrange
    const { openSwitcher, linksIn } = setup()

    // Act
    await openSwitcher()

    // Assert
    const live = linksIn('Live')
    expect(live.map((link) => link.textContent)).toEqual([
      expect.stringMatching(/^AAcme Corp/),
      expect.stringMatching(/^BBeta Industries\(1 child account\)/),
      expect.stringMatching(/^Gamma Services/),
      expect.stringMatching(/^EEpsilon Systems/),
      expect.stringMatching(/^ZZeta Holdings/),
      expect.stringMatching(/^TTheta Group/),
    ])
    const onboarding = linksIn('In onboarding')
    expect(onboarding.map((link) => link.textContent)).toEqual([
      'KKappa LogisticsIn review',
      'LLambda PayAction required',
      'MMu TradingDraft · 29%',
    ])
    const inactive = linksIn('Inactive')
    expect(inactive.map((link) => link.textContent)).toEqual([
      'DDelta SolutionsInactive',
      'EEta EnterprisesInactive',
      'IIota InvestmentsInactive',
      'NNu VenturesRejected',
    ])
  })

  it('places a submitted application with those in review, ahead of one sent back', async () => {
    // Arrange
    await submitMu()
    const { openSwitcher, linksIn } = setup()

    // Act
    await openSwitcher()

    // Assert
    const onboarding = linksIn('In onboarding')
    expect(onboarding.map((link) => link.textContent)).toEqual([
      'KKappa LogisticsIn review',
      'MMu TradingSubmitted',
      'LLambda PayAction required',
    ])
  })

  it('marks the current entity and its approvals', async () => {
    // Arrange
    const { openSwitcher } = setup()

    // Act
    await openSwitcher()

    // Assert
    const acme = screen.getByRole('link', { name: /^Acme Corp/ })
    expect(acme.getAttribute('aria-current')).toBe('page')
    expect(within(acme).getByText('4 waiting for your approval')).toBeDefined()
  })

  it('narrows the list as you type, keeping a matched sub-account’s parent, and says how many match', async () => {
    // Arrange
    const { openSwitcher, linksIn, search } = setup()
    await openSwitcher()

    // Act
    await search('gam')

    // Assert
    const live = linksIn('Live')
    expect(live.map((link) => link.textContent)).toEqual([
      expect.stringMatching(/^BBeta Industries/),
      expect.stringMatching(/^Gamma Services/),
    ])
    expect(screen.queryByRole('list', { name: 'In onboarding' })).toBeNull()
    expect(within(screen.getByRole('dialog', { name: 'Switch entity' })).getByRole('status').textContent).toBe(
      '1 entity',
    )
  })

  it('says so when nothing matches', async () => {
    // Arrange
    const { openSwitcher, search } = setup()
    await openSwitcher()

    // Act
    await search('zzz')

    // Assert
    expect(within(screen.getByRole('dialog', { name: 'Switch entity' })).getByRole('status').textContent).toBe(
      'No entities match “zzz”',
    )
    expect(screen.queryByRole('list', { name: 'Live' })).toBeNull()
  })

  it('opens a live entity’s dashboard and closes', async () => {
    // Arrange
    const { user, openSwitcher } = setup()
    await openSwitcher()

    // Act
    await user.click(screen.getByRole('link', { name: /^Beta Industries/ }))

    // Assert
    expect(await screen.findByText(`Page at /entities/${BETA}`)).toBeDefined()
    expect(screen.queryByRole('dialog', { name: 'Switch entity' })).toBeNull()
  })

  it('opens an application’s banking preview', async () => {
    // Arrange
    const { user, openSwitcher } = setup()
    await openSwitcher()

    // Act
    await user.click(screen.getByRole('link', { name: /^Lambda Pay/ }))

    // Assert
    expect(await screen.findByText(`Page at /entities/${LAMBDA}`)).toBeDefined()
  })

  it('opens a rejected application’s overview, as it has no preview', async () => {
    // Arrange
    const { user, openSwitcher } = setup()
    await openSwitcher()

    // Act
    await user.click(screen.getByRole('link', { name: /^Nu Ventures/ }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${NU}`)).toBeDefined()
  })

  it('goes back to all entities', async () => {
    // Arrange
    const { user, openSwitcher } = setup()
    await openSwitcher()

    // Act
    await user.click(screen.getByRole('link', { name: 'All entities' }))

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
  })

  it('“New entity” starts a draft, opens its overview and closes', async () => {
    // Arrange
    const { user, openSwitcher } = setup()
    await openSwitcher()

    // Act
    await user.click(screen.getByRole('button', { name: 'New entity' }))

    // Assert
    expect(await screen.findByText(/^Page at \/onboarding\/ent_[a-z0-9]{8}$/)).toBeDefined()
    expect(screen.queryByRole('dialog', { name: 'Switch entity' })).toBeNull()
  })

  it('puts focus in the search box, ready to type', async () => {
    // Arrange
    const { openSwitcher } = setup()

    // Act
    await openSwitcher()

    // Assert: focus moves a frame after the popover opens.
    const search = screen.getByRole('searchbox', { name: 'Search entities' })
    await waitFor(() => expect(document.activeElement).toBe(search))
  })

  it('closes on Escape and gives focus back to the card', async () => {
    // Arrange
    const { user, openSwitcher } = setup()
    await openSwitcher()

    // Act
    await user.keyboard('{Escape}')

    // Assert
    expect(screen.queryByRole('dialog', { name: 'Switch entity' })).toBeNull()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /switch entity$/ }))
  })

  it('opens from the rail too', async () => {
    // Arrange
    const { openSwitcher } = setup({ rail: true })

    // Act
    await openSwitcher()

    // Assert
    expect(screen.getByRole('searchbox', { name: 'Search entities' })).toBeDefined()
  })

  it('leaves out groups with nothing in them', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.sam)
    const { pressCard } = setup()

    // Act
    await pressCard()

    // Assert
    const onboarding = await screen.findByRole('list', { name: 'In onboarding' })
    expect(
      within(onboarding)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['NNorthlight StudioDraft · 0%'])
    expect(screen.queryByRole('list', { name: 'Live' })).toBeNull()
    expect(screen.queryByRole('list', { name: 'Inactive' })).toBeNull()
  })

  it('says when the list can’t load', async () => {
    // Arrange
    server.use(http.get(api(endpoints.entities.path), () => unavailable('Service unavailable')))
    const { pressCard } = setup()

    // Act
    await pressCard()

    // Assert
    expect(await screen.findByText('We couldn’t load your entities.')).toBeDefined()
  })

  it('loads the list on Try again once the API is back', async () => {
    // Arrange
    let down = true
    server.use(http.get(api(endpoints.entities.path), () => (down ? unavailable('Service unavailable') : undefined)))
    const { user, pressCard } = setup()
    await pressCard()
    const tryAgain = await screen.findByRole('button', { name: 'Try again' })
    down = false

    // Act
    await user.click(tryAgain)

    // Assert
    expect(await screen.findByRole('list', { name: 'Live' })).toBeDefined()
  })
})
