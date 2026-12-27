import { screen, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { rejectRequest } from '@/test/reject-request'
import { renderApp } from '@/test/render-app'
import { EntitiesPanel } from './entities-panel'
import type { EntityFilter } from './filters'
import { DEMO_EMAIL } from '@/contract'
import { signInAs } from '@/test/session'
import { tableRows } from '@/test/table-rows'
import { BETA, KAPPA, MU } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

function setup(filter?: EntityFilter) {
  const { user, container } = renderApp(<EntitiesPanel filter={filter} />)

  const table = () => screen.findByRole('table', { name: 'Your entities' })
  const row = (name: string) => screen.getByRole('row', { name: new RegExp(`^${name}`) })
  const rows = async () => tableRows(await table())
  const rowText = async (name: string) => (await rows()).find((each) => each.Name === name)

  return { user, container, table, row, rows, rowText }
}

describe('Your entities', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container, table } = setup()
    await table()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows each entity’s type, status, role and last update', async () => {
    // Act
    const { rows, rowText } = setup()

    // Assert
    expect(await rows()).toHaveLength(15) // 13 entities and 2 requests
    expect(await rowText('Acme Corp')).toEqual({
      Name: 'Acme Corp',
      Type: 'Company',
      Status: 'Active',
      Onboarding: '—',
      Role: 'Administrator',
      Updated: '14/12/26',
    })
    expect(await rowText('Delta Solutions')).toEqual({
      Name: 'Delta Solutions',
      Type: 'Company',
      Status: 'Inactive',
      Onboarding: '—',
      Role: 'Approver',
      Updated: '30/10/26',
    })
  })

  it('applications in progress show how far onboarding has got', async () => {
    // Act
    const { rowText } = setup()

    // Assert
    expect((await rowText('Mu Trading'))?.Onboarding).toBe('29%')
    expect((await rowText('Lambda Pay'))?.Onboarding).toBe('71%')
    expect((await rowText('Kappa Logistics'))?.Onboarding).toBe('100%')
    expect((await rowText('Nu Ventures'))?.Onboarding).toBe('—')
  })

  it('a parent shows its child accounts under it', async () => {
    // Act
    const { rows } = setup()

    // Assert
    const names = (await rows()).map((each) => each.Name)
    expect(names[names.indexOf('Beta Industries(1 child account)') + 1]).toBe('Gamma Services')
  })

  it('a requested sub-account waits as Pending under its parent, with no page to open', async () => {
    // Act
    const { rows, rowText } = setup()

    // Assert
    expect((await rows()).slice(0, 5).map((each) => each.Name)).toEqual([
      'Acme Corp',
      'Acme Europe',
      'Beta Industries(1 child account)',
      'Gamma Services',
      'Beta Payroll',
    ])
    expect(await rowText('Beta Payroll')).toEqual({
      Name: 'Beta Payroll',
      Type: 'Sub-account',
      Status: 'Pending',
      Onboarding: '—',
      Role: '—',
      Updated: '14/12/26',
    })
    expect(screen.queryByRole('link', { name: 'Beta Payroll' })).toBeNull()
  })

  it('a rejected sub-account stays under its parent as Rejected, with compliance’s reason below it', async () => {
    // Arrange
    rejectRequest('sub-beta-payroll', 'Payroll needs its own signatory list.')

    // Act
    const { container, rows, rowText } = setup()

    // Assert
    expect(await rowText('Beta Payroll')).toEqual({
      Name: 'Beta Payroll',
      Type: 'Sub-account',
      Status: 'Rejected',
      Onboarding: '—',
      Role: '—',
      Updated: '14/12/26',
    })
    const names = (await rows()).map((each) => each.Name)
    expect(names[names.indexOf('Beta Payroll') + 1]).toBe(
      'Compliance’s reason for Beta Payroll: Payroll needs its own signatory list.',
    )
    await expectNoAxeViolations(container)
  })

  it('a filter leaves requests out, as they aren’t entities yet', async () => {
    // Arrange
    rejectRequest('sub-acme-europe', 'We can’t support this structure.')

    // Act
    const { table } = setup('live')
    await table()

    // Assert
    expect(screen.getByRole('status').textContent).toBe('Showing 6 of 13 entities')
    expect(screen.queryByRole('row', { name: /^Beta Payroll/ })).toBeNull()
    expect(screen.queryByRole('row', { name: /Acme Europe/ })).toBeNull()
  })

  it('a parent can hide its child accounts', async () => {
    // Arrange
    const { user, table, row } = setup()
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'Child accounts of Beta Industries' }))

    // Assert
    expect(within(row('Beta Industries')).getByText('(1 child account)')).toBeDefined()
    expect(
      screen.getByRole('button', { name: 'Child accounts of Beta Industries' }).getAttribute('aria-expanded'),
    ).toBe('false')
    expect(screen.queryByRole('row', { name: /^Gamma Services/ })).toBeNull()
    expect(screen.queryByRole('row', { name: /^Beta Payroll/ })).toBeNull()
  })

  it('clicking a live entity’s row opens its dashboard', async () => {
    // Arrange
    const { user, table, row } = setup()
    await table()

    // Act
    await user.click(within(row('Beta Industries')).getByText('Active'))

    // Assert
    expect(await screen.findByText(`Page at /entities/${BETA}`)).toBeDefined()
  })

  it('clicking an application’s row opens its overview', async () => {
    // Arrange
    const { user, table, row } = setup()
    await table()

    // Act
    await user.click(within(row('Mu Trading')).getByText('Draft'))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
  })

  it('each name is a link, so a keyboard can open it too', async () => {
    // Arrange
    const { user, table } = setup()
    await table()

    // Act
    screen.getByRole('link', { name: 'Kappa Logistics' }).focus()
    await user.keyboard('{Enter}')

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${KAPPA}`)).toBeDefined()
  })

  it('while loading, the panel is marked busy', async () => {
    // Arrange: the list never arrives.
    server.use(http.get(api('/entities'), () => delay('infinite')))

    // Act
    setup()

    // Assert
    const panel = await screen.findByRole('region', { name: 'Your entities' })
    expect(panel.getAttribute('aria-busy')).toBe('true')
    expect(screen.queryByRole('table')).toBeNull()
  })

  it('if the list fails to load, Retry tries again', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => unavailable('Service unavailable')))
    const { user, table } = setup()
    expect((await screen.findByRole('alert')).textContent).toContain('We couldn’t load your entities.')
    server.resetHandlers()

    // Act
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    // Assert
    expect(await table()).toBeDefined()
  })

  it('if only the requests fail to load, it says so rather than leave them out', async () => {
    // Arrange
    server.use(http.get(api('/sub-account-requests'), () => unavailable('Service unavailable')))
    const { user, table, row } = setup()
    await screen.findByRole('alert')
    server.resetHandlers()

    // Act
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    // Assert
    await table()
    expect(row('Beta Payroll')).toBeDefined()
  })

  it('with no entities, it says so', async () => {
    // Arrange
    server.use(http.get(api('/entities'), () => HttpResponse.json([])))

    // Act
    setup()

    // Assert
    const panel = within(await screen.findByRole('region', { name: 'Your entities' }))
    expect(await panel.findByText('No entities yet')).toBeDefined()
    expect(panel.getAllByRole('button', { name: 'New entity' })).toHaveLength(2)
  })

  it('“New entity” starts a draft and opens its overview', async () => {
    // Arrange
    const { user, table } = setup()
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'New entity' }))

    // Assert
    expect(await screen.findByText(/^Page at \/onboarding\/ent_[a-z0-9]{8}$/)).toBeDefined()
  })

  it('a new draft shows no type until its Entity type section is done', async () => {
    // Arrange
    const { user, table, rowText } = setup()
    await table()

    // Act
    await user.click(screen.getByRole('button', { name: 'New entity' }))

    // Assert
    await screen.findByText(/^Page at \/onboarding\//)
    await screen.findByRole('row', { name: /^New entity/ })
    expect((await rowText('New entity'))?.Type).toBe('—')
  })
})
