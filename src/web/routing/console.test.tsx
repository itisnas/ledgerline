import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { ACME, KAPPA, NU } from '@/server/seeds/entity-ids'
import { breadcrumb, mainNav } from '@/test/landmarks'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'
import { apiClient } from '@/web/api/client'

startMockServer()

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
    expect(await nav.findByRole('link', { name: /^Sub-account requests\s*3$/ })).toBeTruthy()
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

  it('opens the requests on the tab its address holds, as after a reload', async () => {
    // Act
    startApp('/compliance/requests?tab=virtual-ibans')

    // Assert
    const requests = within(await screen.findByRole('table', { name: 'Virtual IBANs' }))
    expect(await requests.findByRole('row', { name: /Treasury/ })).toBeTruthy()
    expect(screen.getByRole('tab', { name: /Virtual IBANs/ }).getAttribute('aria-selected')).toBe('true')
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
