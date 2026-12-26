import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Service } from '@/contract'
import { api } from '@/server/http'
import { saveHealth } from '@/server/store/demo'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'
import { apiClient } from '@/web/api/client'
import { VENDORS } from '@/server/seeds/account-ids'
import { ACME, KAPPA, LAMBDA, MU, NU, THETA } from '@/server/seeds/entity-ids'
import { ANDREW_PERSON, BEN, DANIEL, KENJI } from '@/server/seeds/person-ids'

const server = startMockServer()

const mainNav = async () => within(await screen.findByRole('navigation', { name: 'Main' }))
const breadcrumb = async () => (await screen.findByRole('navigation', { name: 'Breadcrumb' })).textContent

// A reset database has nobody signed in.
describe('signed out', () => {
  it('a visitor is sent to sign in', async () => {
    // Act
    startApp(`/entities/${ACME}/payments`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeTruthy()
  })

  it('the code page without a sign-in first goes back to sign in', async () => {
    // Act
    startApp('/mfa')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeTruthy()
  })

  it.each([
    ['/sign-in', 'Sign in'],
    ['/sign-up', 'Create your account'],
    ['/forgot-password', 'Reset your password'],
  ])('%s opens on its own, without the shell', async (path, title) => {
    // Arrange: nothing, the address alone

    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
    expect(screen.getByRole('contentinfo').textContent).toBe('Portfolio recreation. All data is fictional.')
    expect(screen.queryByRole('navigation', { name: 'Main' })).toBeNull()
    await waitFor(() => expect(document.title).toBe(`${title} · Ledgerline`))
  })

  it('moving between signed-out pages moves focus to the new page’s content', async () => {
    // Arrange
    startApp('/sign-in')

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Create an account' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Create your account' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('the design system’s tab says so', async () => {
    // Act
    startApp('/design-system')

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Design system' })
    await waitFor(() => expect(document.title).toBe('Design system · Ledgerline'))
  })

  it('the email code page with no sign-up waiting goes back to sign up', async () => {
    // Act
    startApp('/verify-email')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Create your account' })).toBeTruthy()
  })
})

describe('as a client', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it.each([
    ['/', 'Hello, Andrew.'],
    [`/entities/${ACME}`, 'Acme Corp'],
  ])('an onboarding outage leaves %s working', async (path, heading) => {
    // Arrange
    saveHealth({ mode: 'partial', partialService: 'onboarding', schedule: null })

    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: heading }, { timeout: 3000 })).toBeTruthy()
  })

  it.each<Service>(['onboarding', 'payments', 'fx'])(
    'a %s outage leaves an entity’s accounts working',
    async (service) => {
      // Arrange
      saveHealth({ mode: 'partial', partialService: service, schedule: null })

      // Act
      startApp(`/entities/${ACME}/accounts`)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'Accounts' }, { timeout: 3000 })).toBeTruthy()
      expect(await screen.findByRole('article', { name: 'Clients' })).toBeTruthy()
    },
  )

  it('an outage the presenter left on is still on when the app starts again: the banner warns, the sidebar says so', async () => {
    // Arrange
    saveHealth({ mode: 'partial', partialService: 'fx', schedule: null })

    // Act
    startApp(`/entities/${ACME}`)

    // Assert
    // The whole app starts first, then its first health check: slower than one wait allows on CI.
    expect(await screen.findByRole('heading', { level: 1, name: 'Acme Corp' }, { timeout: 3000 })).toBeTruthy()
    const nav = await mainNav()
    expect(await nav.findByText('Degraded', undefined, { timeout: 3000 })).toBeTruthy()
    expect(screen.getByRole('status', { name: 'Connection' }).textContent).toBe(
      'FX quotes are temporarily unavailable. Everything else is working.',
    )
  })

  it.each([
    ['/', 'Hello, Andrew.'],
    ['/applications', 'Applications'],
    [`/onboarding/${MU}`, 'Mu Trading'],
    [`/onboarding/${MU}/entity-type`, 'Entity type'],
    ['/settings', 'Settings'],
    ['/legal', 'Legal'],
    ['/help', 'Help & Support'],
    [`/entities/${ACME}`, 'Acme Corp'],
    [`/entities/${ACME}/accounts`, 'Accounts'],
    [`/entities/${ACME}/accounts/${VENDORS}`, 'Vendors'],
    [`/entities/${ACME}/payments`, 'Payments'],
    [`/entities/${ACME}/payments/new`, 'New payment'],
    [`/entities/${ACME}/payments/bulk`, 'Bulk payment'],
    [`/entities/${ACME}/approvals`, 'Approvals'],
    [`/entities/${ACME}/trades`, 'Trades'],
    [`/entities/${ACME}/trades/new`, 'New trade'],
    [`/entities/${ACME}/transactions`, 'Transactions'],
    [`/entities/${ACME}/bills`, 'Bills'],
    [`/entities/${ACME}/invoices`, 'Invoices'],
    [`/entities/${ACME}/invoices/new`, 'New invoice'],
    [`/entities/${ACME}/users`, 'User admin'],
    [`/entities/${ACME}/payees`, 'Payees'],
  ])('%s opens inside the shell, titled %s', async (path, title) => {
    // Arrange: nothing, the address alone

    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
    expect(await mainNav()).toBeTruthy()
  })

  it.each(['/compliance', `/compliance/applications/${KAPPA}`, '/compliance/audit'])(
    'gets no access to the console’s %s',
    async (path) => {
      // Arrange: nothing, the address alone

      // Act
      startApp(path)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeTruthy()
      expect(screen.queryByText('Internal · Ledgerline staff only')).toBeNull()
      await waitFor(() => expect(document.title).toMatch(/^No access · /))
    },
  )

  it.each(['/nope', '/entities/unknown-entity/payments', `/entities/${MU}`, `/entities/${ACME}/accounts/acc-nope`])(
    'finds nothing at %s, inside the shell (an application has no banking pages yet)',
    async (path) => {
      // Arrange: nothing, the address alone

      // Act
      startApp(path)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'We can’t find that page' })).toBeTruthy()
      expect(await mainNav()).toBeTruthy()
      await waitFor(() => expect(document.title).toMatch(/^Page not found · /))
    },
  )

  it.each([
    ['/compliance', 'You don’t have access to this page'],
    ['/nowhere', 'We can’t find that page'],
  ])('%s offers the way back to the dashboard', async (path, heading) => {
    // Arrange
    startApp(path)
    await screen.findByRole('heading', { level: 1, name: heading })

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Back to dashboard' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })).toBeTruthy()
  })

  it('a page that isn’t built yet says so, without the slice that brings it', async () => {
    // Act
    startApp(`/entities/${ACME}/payments`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Payments' })).toBeTruthy()
    expect(screen.getByText('Coming soon')).toBeTruthy()
    expect(screen.getByText('We’re still building this page.')).toBeTruthy()
  })

  it('opens the dashboard on the filter its address holds, still marked in the sidebar', async () => {
    // Act
    startApp('/?filter=action-required')

    // Assert
    await screen.findByRole('table', { name: 'Your entities' })
    expect(screen.getByRole('button', { name: /^Action required/ }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Showing 1 of 13 entities')).toBeTruthy()
    expect((await mainNav()).getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBe('page')
  })

  it('a filter the dashboard doesn’t have is dropped', async () => {
    // Act
    startApp('/?filter=typo')

    // Assert
    await screen.findByRole('table', { name: 'Your entities' })
    expect(screen.queryAllByRole('button', { pressed: true })).toEqual([])
  })

  it.each([
    ['puts its filter in the address', '/', '/?filter=live'],
    ['takes its filter out of the address once pressed again', '/?filter=live', '/'],
  ])('a stat card %s', async (_, before, after) => {
    // Arrange
    const { address } = startApp(before)
    await screen.findByRole('table', { name: 'Your entities' })

    // Act
    await userEvent.click(screen.getByRole('button', { name: /^Live entities/ }))

    // Assert
    expect(address()).toBe(after)
  })

  // The router reads bare digits as a number.
  it.each(['contr', '789134'])('opens Accounts on the search its address holds: %s', async (typed) => {
    // Act
    startApp(`/entities/${ACME}/accounts?q=${typed}`)

    // Assert
    expect(await screen.findByRole('article', { name: 'Contractors' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search accounts or IBANs' }).value).toBe(typed)
    expect(screen.queryByRole('article', { name: 'Vendors' })).toBeNull()
  })

  it('typing in Accounts puts the search in the address', async () => {
    // Arrange
    const { address } = startApp(`/entities/${ACME}/accounts`)
    const search = await screen.findByRole('searchbox', { name: 'Search accounts or IBANs' })

    // Act
    await userEvent.type(search, 'client')

    // Assert
    expect(address()).toBe(`/entities/${ACME}/accounts?q=client`)
  })

  it('clearing the Accounts search takes it out of the address', async () => {
    // Arrange
    const { address } = startApp(`/entities/${ACME}/accounts?q=client`)
    const search = await screen.findByRole('searchbox', { name: 'Search accounts or IBANs' })

    // Act
    await userEvent.clear(search)

    // Assert
    expect(address()).toBe(`/entities/${ACME}/accounts`)
  })

  it('a letter added inside the Accounts search leaves the caret after it', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts?q=contrators`)
    const search = await screen.findByRole<HTMLInputElement>('searchbox', { name: 'Search accounts or IBANs' })

    // Act
    await userEvent.type(search, 'c', { initialSelectionStart: 6, initialSelectionEnd: 6 })

    // Assert
    expect(search.value).toBe('contractors')
    expect(search.selectionStart).toBe(7)
  })

  it('opening Accounts again from the sidebar clears the search', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts?q=contr`)
    await screen.findByRole('article', { name: 'Contractors' })

    // Act
    await userEvent.click((await mainNav()).getByRole('link', { name: 'Accounts' }))

    // Assert
    expect(await screen.findByRole('article', { name: 'Vendors' })).toBeTruthy()
    expect(screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search accounts or IBANs' }).value).toBe('')
  })

  it('the sidebar moves between pages and marks where you are', async () => {
    // Arrange
    startApp(`/entities/${ACME}`)
    const nav = await mainNav()

    // Act
    await userEvent.click(nav.getByRole('link', { name: 'Payments' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Payments' })).toBeTruthy()
    expect(nav.getByRole('link', { name: 'Payments' }).getAttribute('aria-current')).toBe('page')
    expect(nav.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current')).toBeNull()
    expect(await breadcrumb()).toMatch(/Acme Corp.*Payments/)
    expect(nav.getByRole('link', { name: /Approvals/ }).textContent).toContain('4')
  })

  it.each([
    [`/entities/${ACME}`, 'Acme Corp', 'Acme Corp · Ledgerline'],
    [`/entities/${ACME}/payments`, 'Payments', 'Payments · Acme Corp · Ledgerline'],
    [`/entities/${ACME}/accounts/${VENDORS}`, 'Vendors', 'Vendors · Acme Corp · Ledgerline'],
  ])('the tab at %s says which page it is and where it sits', async (path, heading, title) => {
    // Act
    startApp(path)

    // Assert
    await screen.findByRole('heading', { level: 1, name: heading })
    await waitFor(() => expect(document.title).toBe(title))
  })

  it('opening another page announces it, as a screen reader would otherwise hear nothing', async () => {
    // Arrange
    startApp(`/entities/${ACME}`)
    const nav = await mainNav()

    // Act
    await userEvent.click(nav.getByRole('link', { name: 'Payments' }))

    // Assert: read out, and focus stays on the link, so the next Tab carries on from it.
    await waitFor(() =>
      expect(screen.getAllByRole('status').map((status) => status.textContent)).toContain(
        'Payments · Acme Corp · Ledgerline',
      ),
    )
    expect(document.activeElement).toBe(nav.getByRole('link', { name: 'Payments' }))
  })

  it('following a link that goes with its page moves focus to the new page’s content', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts`)

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Vendors' }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Vendors' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('choosing a page from a menu that goes with its page moves focus to the new page’s content', async () => {
    // Arrange
    startApp(`/entities/${ACME}`)
    await userEvent.click(await screen.findByRole('button', { name: 'New payment' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: /Single payment/ }))

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'New payment' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('Back before a slow page has loaded moves focus to the content of the page it returns to', async () => {
    // Arrange: the application never loads, and its loading view has replaced the link
    server.use(http.get(api('/applications/:id'), () => new Promise<never>(() => {})))
    const { goBack } = startApp('/')
    await userEvent.click(await screen.findByRole('link', { name: 'Mu Trading' }))
    await screen.findByRole('heading', { level: 1, name: 'Application' })

    // Act
    act(goBack)

    // Assert
    await screen.findByRole('heading', { level: 1, name: 'Hello, Andrew.' })
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('main')))
  })

  it('opening the app takes no focus, so its first Tab stop is the skip link', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts`)
    await screen.findByRole('link', { name: 'Vendors' })

    // Act
    await userEvent.tab()

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'Skip to content' }))
  })

  it('an entity opened from the dashboard draws its loading view while its summary is on the way', async () => {
    // Arrange: the entity list cached by the dashboard, the summary never answered
    server.use(http.get(api(endpoints.entitySummary.path), () => new Promise<never>(() => {})))
    startApp('/')

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Acme Corp' }))

    // Assert
    const main = within(await screen.findByRole('main', { name: 'Loading Ledgerline' }))
    expect(main.getByRole('heading', { level: 1, name: 'Acme Corp' })).toBeTruthy()
    expect(main.getByRole('button', { name: 'New payment' })).toBeTruthy()
  })

  it('an account opens from its card, under Accounts', async () => {
    // Arrange
    startApp(`/entities/${ACME}/accounts`)

    // Act
    await userEvent.click(await screen.findByRole('link', { name: 'Vendors' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Vendors' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Acme Corp.*Accounts.*Vendors$/)
  })

  it.each([
    ['?details=local', 'Local (UK)'],
    ['', 'International'],
    ['?details=typo', 'International'],
  ])('an account at “%s” opens its details on %s', async (search, tab) => {
    // Act
    startApp(`/entities/${ACME}/accounts/${VENDORS}${search}`)

    // Assert
    expect(await screen.findByRole('tab', { name: tab, selected: true })).toBeTruthy()
  })

  it('choosing a details tab puts it in the address', async () => {
    // Arrange
    const { address } = startApp(`/entities/${ACME}/accounts/${VENDORS}`)

    // Act
    await userEvent.click(await screen.findByRole('tab', { name: 'Local (UK)' }))

    // Assert
    expect(await screen.findByRole('tab', { name: 'Local (UK)', selected: true })).toBeTruthy()
    expect(address()).toBe(`/entities/${ACME}/accounts/${VENDORS}?details=local`)
  })

  it('an application’s overview sits under Applications', async () => {
    // Act
    startApp(`/onboarding/${MU}`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Applications.*Mu Trading$/)
    const nav = await mainNav()
    expect(nav.getByRole('link', { name: 'Applications' }).getAttribute('aria-current')).toBe('page')
  })

  it('an approved application’s overview is its live screen, at the entity’s level', async () => {
    // Act
    startApp(`/onboarding/${THETA}`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Theta Group is live' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Theta Group.*Welcome$/)
  })

  it('an application still in onboarding has no live screen: its address opens the overview', async () => {
    // Act
    startApp(`/onboarding/${MU}/live`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
  })

  it('a section sits under its application', async () => {
    // Act
    startApp(`/onboarding/${MU}/entity-type`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Entity type' })).toBeTruthy()
    expect(await breadcrumb()).toMatch(/^Applications.*Mu Trading.*Entity type$/)
    const nav = await mainNav()
    expect(nav.getByRole('link', { name: 'Applications' }).getAttribute('aria-current')).toBe('page')
  })

  it.each([
    ['a person', MU, KENJI, 'Edit Kenji Mori'],
    ['a new person', MU, 'new', 'Add person'],
    // More information needed, so it can be changed.
    ['a person compliance asked about', LAMBDA, DANIEL, 'Edit Daniel Osei'],
  ])(
    'the People section opens the drawer its address holds, %s, as after a reload',
    async (_, appId, person, title) => {
      // Act
      startApp(`/onboarding/${appId}/people?person=${person}`)

      // Assert
      expect(await screen.findByRole('dialog', { name: title })).toBeTruthy()
    },
  )

  it.each([
    ['nobody on the application', MU, 'typo'],
    ['someone on another application', MU, DANIEL],
    ['a number', MU, '42'],
    ['a person, once it is with compliance', KAPPA, ANDREW_PERSON],
    ['a new person, once it is with compliance', KAPPA, 'new'],
    ['a new person, once it was rejected', NU, 'new'],
  ])('a People section whose address names %s opens without a drawer', async (_, appId, person) => {
    // Act
    startApp(`/onboarding/${appId}/people?person=${person}`)

    // Assert
    expect(await screen.findByRole('article', { name: 'Andrew Mensah' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('“Add person” puts its drawer in the address', async () => {
    // Arrange
    const { address } = startApp(`/onboarding/${MU}/people`)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Add person' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Add person' })).toBeTruthy()
    expect(address()).toBe(`/onboarding/${MU}/people?person=new`)
  })

  it('editing someone puts their id in the address', async () => {
    // Arrange
    const { address } = startApp(`/onboarding/${MU}/people`)
    await userEvent.click(await screen.findByRole('button', { name: 'More for Kenji Mori' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Edit Kenji Mori' })).toBeTruthy()
    expect(address()).toBe(`/onboarding/${MU}/people?person=${KENJI}`)
  })

  it.each([
    [KENJI, 'Cancel', 'More for Kenji Mori'],
    [KENJI, 'Save changes', 'More for Kenji Mori'],
    ['new', 'Close', 'Add person'],
  ])(
    'leaving a linked drawer, %s, with “%s” clears the address and focuses its button',
    async (person, leave, button) => {
      // Arrange
      const { address } = startApp(`/onboarding/${MU}/people?person=${person}`)
      const drawer = within(await screen.findByRole('dialog'))

      // Act
      await userEvent.click(drawer.getByRole('button', { name: leave }))

      // Assert
      await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: button })))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(address()).toBe(`/onboarding/${MU}/people`)
    },
  )

  it('a link to someone since removed opens without a drawer', async () => {
    // Arrange
    await apiClient.send(endpoints.removePerson, undefined, { params: { id: MU, personId: BEN } })

    // Act
    startApp(`/onboarding/${MU}/people?person=${BEN}`)

    // Assert
    expect(await screen.findByRole('article', { name: 'Kenji Mori' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Back from an open drawer leaves the section', async () => {
    // Arrange
    const { goBack } = startApp(`/onboarding/${MU}`)
    await userEvent.click(await screen.findByRole('link', { name: 'Continue People' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add person' }))
    await screen.findByRole('dialog', { name: 'Add person' })

    // Act
    act(goBack)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('a save that lands after Back doesn’t bring the section back', async () => {
    // Arrange: the save waits until Back has left the section
    let answerSave = () => {}
    const held = new Promise<void>((resolve) => (answerSave = resolve))
    server.use(http.put(api('/applications/:id/people/:personId'), () => held))
    const { address, goBack } = startApp(`/onboarding/${MU}`)
    await userEvent.click(await screen.findByRole('link', { name: 'Continue People' }))
    await userEvent.click(await screen.findByRole('button', { name: 'More for Kenji Mori' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    const drawer = within(await screen.findByRole('dialog', { name: 'Edit Kenji Mori' }))
    await userEvent.click(drawer.getByRole('button', { name: 'Save changes' }))
    act(goBack)
    await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })

    // Act
    answerSave()

    // Assert: the overview has the save, and is still the page
    expect(await screen.findByText(/Last saved 15\/12\/26/)).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    expect(address()).toBe(`/onboarding/${MU}`)
  })
})

describe('in the Compliance console', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.nadia)
  })

  it('has its own sidebar, with counts, and a top bar that says it is internal', async () => {
    // Act
    startApp('/compliance')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy()
    expect(screen.getByText('Internal · Ledgerline staff only')).toBeTruthy()
    const nav = await mainNav()
    expect(nav.getByRole('link', { name: 'Overview' }).getAttribute('aria-current')).toBe('page')
    expect(nav.getByRole('link', { name: /^Applications/ }).textContent).toBe('Applications2')
    expect(nav.getByRole('link', { name: /^Sub-account requests/ }).textContent).toBe('Sub-account requests3')
    expect(nav.queryByRole('button', { name: /switch entity$/ })).toBeNull()
  })

  it('the account menu says who the presenter is now, and offers the client app', async () => {
    // Arrange
    startApp('/compliance')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Nadia Karim, account menu' }))

    // Assert
    const menu = within(await screen.findByRole('menu'))
    expect(menu.getByText('Nadia Karim · Compliance lead')).toBeTruthy()
    expect(menu.getByRole('menuitem', { name: 'Switch to client app' })).toBeTruthy()
  })

  it('Settings opens from the account menu, still in the console', async () => {
    // Arrange
    startApp('/compliance')
    await userEvent.click(await screen.findByRole('button', { name: 'Nadia Karim, account menu' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Settings' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeTruthy()
    expect(await breadcrumb()).toBe('ComplianceSettings')
    expect(screen.getByText('Internal · Ledgerline staff only')).toBeTruthy()
  })

  it.each([
    ['/settings', 'Settings'],
    ['/help', 'Help & Support'],
    ['/legal', 'Legal'],
  ])('%s, which both sides use, opens in the console', async (path, title) => {
    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeTruthy()
    expect(screen.getByText('Internal · Ledgerline staff only')).toBeTruthy()
    expect((await mainNav()).getByRole('link', { name: 'Audit log' })).toBeTruthy()
    expect(await breadcrumb()).toBe(`Compliance${title}`)
  })

  it.each([
    '/applications',
    `/onboarding/${KAPPA}`,
    `/onboarding/${KAPPA}/company-details`,
    `/entities/${ACME}/accounts`,
    '/entities/unknown-entity',
  ])('gets no access to the client’s %s, whether or not it exists', async (path) => {
    // Act
    startApp(path)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'You don’t have access to this page' })).toBeTruthy()
    expect(screen.getByText('This page is for clients. Review their applications in the console.')).toBeTruthy()
    expect(screen.getByText('Internal · Ledgerline staff only')).toBeTruthy()
    await waitFor(() => expect(document.title).toBe('No access · Compliance · Ledgerline'))
  })

  it.each(['/nope', '/compliance/applications/unknown-case'])(
    'finds nothing at %s, inside the console',
    async (path) => {
      // Act
      startApp(path)

      // Assert
      expect(await screen.findByRole('heading', { level: 1, name: 'We can’t find that page' })).toBeTruthy()
      expect(screen.getByText('Internal · Ledgerline staff only')).toBeTruthy()
      await waitFor(() => expect(document.title).toBe('Page not found · Compliance · Ledgerline'))
    },
  )

  it('staff who open the client’s dashboard land in the console', async () => {
    // Act
    startApp('/')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy()
    expect(screen.getByText('Internal · Ledgerline staff only')).toBeTruthy()
  })

  it('has no Screening page of its own: hits are resolved in each case', async () => {
    // Act
    startApp('/compliance/screening')

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'We can’t find that page' })).toBeTruthy()
    expect((await mainNav()).queryByRole('link', { name: 'Screening' })).toBeNull()
  })

  it('a page that doesn’t exist offers the way back to the console’s overview', async () => {
    // Arrange
    startApp('/compliance/nowhere')
    await screen.findByRole('heading', { level: 1, name: 'We can’t find that page' })

    // Act
    await userEvent.click(screen.getByRole('link', { name: 'Back to overview' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy()
  })

  it('opens the queue on the view its address holds, as after a reload', async () => {
    // Act
    startApp('/compliance/applications?tab=decided&risk=%5B%22High%22%5D')

    // Assert
    const decided = within(await screen.findByRole('table', { name: 'Decided' }))
    expect(await decided.findByRole('row', { name: /Nu Ventures/ })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Decided/ }).getAttribute('aria-selected')).toBe('true')
    expect(screen.getByText('3 applications')).toBeTruthy()
  })

  it('opens the audit log on the view its address holds, and drops what it can’t read', async () => {
    // Act
    startApp('/compliance/audit?action=%22Rejected%22&within=%22all%22&page=%22two%22')

    // Assert
    const log = within(await screen.findByRole('table', { name: 'Audit log' }))
    expect(await log.findByRole('row', { name: /Tidewell Seafoods/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Action: Rejected' })).toBeTruthy()
    expect(screen.getByText('1–3 of 3 entries')).toBeTruthy()
  })

  it.each([
    [KAPPA, 'company', 'companies-house', 'Companies House'],
    [KAPPA, 'people', 'identity-results', 'Identity results'],
    [KAPPA, 'documents', 'proof-of-address', 'Proof of address'],
    [KAPPA, 'screening', `${KAPPA}-pep`, 'PEP hit'],
    ['rho', 'screening', 'rho-pep', 'PEP hit'],
    // Rejected, so locked: it can still be read.
    [NU, 'people', 'identity-results', 'Identity results'],
  ])(
    'the case %s at %s opens the sheet its address holds, %s, as after a reload',
    async (appId, section, sheet, title) => {
      // Act
      startApp(`/compliance/applications/${appId}?section=${section}&sheet=${sheet}`)

      // Assert
      expect(await screen.findByRole('dialog', { name: title })).toBeTruthy()
    },
  )

  it.each([
    ['evidence that doesn’t exist', 'section=company&sheet=typo'],
    ['another section’s evidence', 'section=company&sheet=proof-of-address'],
    ['another case’s hit', 'section=screening&sheet=rho-pep'],
    ['a number', 'section=company&sheet=42'],
  ])('a case whose address names %s opens without a sheet', async (_, search) => {
    // Act
    startApp(`/compliance/applications/${KAPPA}?${search}`)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Kappa Logistics' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('a case whose address names no section it has opens on its first', async () => {
    // Act
    startApp(`/compliance/applications/${KAPPA}?section=typo`)

    // Assert
    expect(await screen.findByRole('heading', { level: 2, name: 'Entity type' })).toBeTruthy()
  })

  it.each([
    ['company', 'Compare with Companies House', 'companies-house'],
    ['screening', 'Review PEP hit', `${KAPPA}-pep`],
  ])('in %s, “%s” puts its sheet in the address', async (section, button, sheet) => {
    // Arrange
    const { address } = startApp(`/compliance/applications/${KAPPA}?section=${section}`)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: button }))

    // Assert
    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(address()).toBe(`/compliance/applications/${KAPPA}?section=${section}&sheet=${sheet}`)
  })

  it.each([
    ['company', 'companies-house', 'Compare with Companies House'],
    ['screening', `${KAPPA}-pep`, 'Review PEP hit'],
  ])('closing a linked sheet in %s, %s, clears the address and focuses its button', async (section, sheet, button) => {
    // Arrange
    const { address } = startApp(`/compliance/applications/${KAPPA}?section=${section}&sheet=${sheet}`)
    const dialog = within(await screen.findByRole('dialog'))

    // Act
    await userEvent.click(dialog.getAllByRole('button', { name: 'Close' })[0])

    // Assert
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: button })))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(address()).toBe(`/compliance/applications/${KAPPA}?section=${section}`)
  })

  it('flagging from a linked sheet closes it, then opens the field’s flag', async () => {
    // Arrange
    const { address } = startApp(`/compliance/applications/${KAPPA}?section=company&sheet=companies-house`)
    const sheet = within(await screen.findByRole('dialog', { name: 'Companies House' }))

    // Act
    await userEvent.click(sheet.getByRole('button', { name: 'Flag Registered address' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Flag Registered address' })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Companies House' })).toBeNull()
    expect(address()).toBe(`/compliance/applications/${KAPPA}?section=company`)
  })

  it('a link opens the hit it names, not only the first one open', async () => {
    // Arrange: Omicron has a Sanctions hit and a PEP hit
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'omicron' } })

    // Act
    startApp('/compliance/applications/omicron?section=screening&sheet=omicron-pep')

    // Assert
    expect(await screen.findByRole('dialog', { name: 'PEP hit' })).toBeTruthy()
  })

  it('Back from an open sheet leaves the section', async () => {
    // Arrange
    const { goBack } = startApp(`/compliance/applications/${KAPPA}?section=people`)
    await userEvent.click(await screen.findByRole('link', { name: /Company details/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Compare with Companies House' }))
    await screen.findByRole('dialog', { name: 'Companies House' })

    // Act
    act(goBack)

    // Assert
    expect(await screen.findByRole('heading', { level: 2, name: 'People' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('Back to another section of the same page leaves focus alone', async () => {
    // Arrange: clicking the top bar's text leaves nothing focused
    const { goBack } = startApp(`/compliance/applications/${KAPPA}?section=people`)
    await userEvent.click(await screen.findByRole('link', { name: /Company details/ }))
    await screen.findByRole('heading', { level: 2, name: 'Company details' })
    await userEvent.click(screen.getByText('Internal · Ledgerline staff only'))

    // Act
    act(goBack)

    // Assert
    await screen.findByRole('heading', { level: 2, name: 'People' })
    expect(document.activeElement).toBe(document.body)
  })

  it('resetting the demo keeps the presenter in the console', async () => {
    // Arrange
    startApp('/compliance/audit')
    await userEvent.click(await screen.findByRole('button', { name: 'Demo' }))
    const sheet = within(await screen.findByRole('dialog', { name: 'Demo controls' }))
    await userEvent.click(sheet.getByRole('button', { name: 'Reset demo data' }))

    // Act
    const confirm = within(sheet.getByRole('group', { name: 'Reset all demo data?' }))
    await userEvent.click(confirm.getByRole('button', { name: 'Reset' }))

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeTruthy()
  })
})
