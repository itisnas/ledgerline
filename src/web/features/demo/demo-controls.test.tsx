import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { read } from '@/server/store/db'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import type { ShellEntity } from '@/web/features/shell/static-shell'
import { DEMO_EMAIL } from '@/contract'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { BackendHealth } from './backend-health'
import { IdChecksControl, RoleControl, TimeSpeedControl } from './demo-settings'
import { DemoControls } from './demo-controls'
import { ResetDemo } from './reset-demo'
import { CLIENTS, VENDORS } from '@/server/seeds/account-ids'
import { ACME, DELTA } from '@/server/seeds/entity-ids'
import { PaymentsControl } from './payments-control'

const server = startMockServer()

const acme: ShellEntity = { id: ACME, name: 'Acme Corp', role: 'Administrator' }

const payIntoAcme = <PaymentsControl entityId={ACME} onDone={() => {}} />
const resetDemo = <ResetDemo onDone={() => {}} />

/** The backend refusing, as in an outage. */
const down = () => unavailable('Service unavailable')

/** One of the demo controls, or all of them. */
function setup(control: ReactNode) {
  const { user, container } = renderApp(control)

  const press = async (name: string) => user.click(await screen.findByRole('button', { name }))
  const pressedIn = (group: string) =>
    within(screen.getByRole('group', { name: group }))
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.textContent)

  return { user, container, press, pressedIn }
}

describe('Role in this entity', () => {
  it('while loading, no role is shown as selected', async () => {
    // Arrange: the settings request never answers.
    server.use(http.get(api('/__demo/settings'), () => new Promise<never>(() => {})))

    // Act
    const { pressedIn } = setup(<RoleControl entity={acme} />)

    // Assert
    await screen.findByRole('group', { name: 'Role in Acme Corp' })
    expect(pressedIn('Role in Acme Corp')).toEqual([])
  })

  it('with nothing stored, shows the entity’s own role', async () => {
    // Act
    setup(<RoleControl entity={acme} />)

    // Assert
    expect(await screen.findByRole('button', { name: 'Administrator', pressed: true })).toBeDefined()
  })

  it('if the settings fail to load, no role is shown as selected', async () => {
    // Arrange
    server.use(http.get(api('/__demo/settings'), down))

    // Act
    const { pressedIn } = setup(<RoleControl entity={acme} />)

    // Assert
    await screen.findByRole('group', { name: 'Role in Acme Corp' })
    expect(pressedIn('Role in Acme Corp')).toEqual([])
  })

  it('picking a role selects it and stores it for this entity', async () => {
    // Arrange
    const { container, press } = setup(<RoleControl entity={acme} />)
    await screen.findByRole('button', { name: 'Administrator', pressed: true })

    // Act
    await press('Viewer')

    // Assert
    expect(await screen.findByRole('button', { name: 'Viewer', pressed: true })).toBeDefined()
    expect(read().demo.roles[ACME]).toBe('Viewer')
    await expectNoAxeViolations(container)
  })
})

describe('Time speed', () => {
  it('Fast is selected and stored', async () => {
    // Arrange
    const { press } = setup(<TimeSpeedControl />)
    await screen.findByRole('button', { name: 'Normal', pressed: true })

    // Act
    await press('Fast (5×)')

    // Assert
    expect(await screen.findByRole('button', { name: 'Fast (5×)', pressed: true })).toBeDefined()
    expect(read().demo.timeSpeed).toBe('fast')
  })
})

describe('ID checks', () => {
  it('Fail is selected and stored, so links sent from now on end Failed', async () => {
    // Arrange
    const { press } = setup(<IdChecksControl />)
    await screen.findByRole('button', { name: 'Pass', pressed: true })

    // Act
    await press('Fail')

    // Assert
    expect(await screen.findByRole('button', { name: 'Fail', pressed: true })).toBeDefined()
    expect(read().demo.idChecks).toBe('fail')
  })
})

describe('a demo control the backend refuses', () => {
  it.each([
    { what: 'a role', control: <RoleControl entity={acme} />, before: 'Administrator', picked: 'Viewer' },
    { what: 'the time speed', control: <TimeSpeedControl />, before: 'Normal', picked: 'Fast (5×)' },
    { what: 'how ID checks end', control: <IdChecksControl />, before: 'Pass', picked: 'Fail' },
    { what: 'the backend’s health', control: <BackendHealth />, before: 'Healthy', picked: 'Down' },
  ])('says $what didn’t change, and keeps the old choice', async ({ control, before, picked }) => {
    // Arrange
    server.use(http.put(api('/__demo/settings'), down), http.put(api('/__demo/health'), down))
    const { press } = setup(control)
    await screen.findByRole('button', { name: before, pressed: true })

    // Act
    await press(picked)

    // Assert
    expect(await screen.findByText('We couldn’t change that demo setting. Try again.')).toBeDefined()
    expect(screen.getByRole('button', { name: before, pressed: true })).toBeDefined()
  })
})

describe('Simulate inbound payment', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it('pays into the entity’s first account from Northwind Traders, unless told otherwise', async () => {
    // Arrange
    const { container, press } = setup(payIntoAcme)
    await press('Simulate inbound payment')
    expect(screen.getByRole('combobox', { name: 'Account' }).textContent).toContain('Vendors')
    await expectNoAxeViolations(container)

    // Act
    await press('Pay in')

    // Assert
    expect(await screen.findByText('£12,500.00 received from Northwind Traders')).toBeTruthy()
    expect(read().transactions.at(-1)).toMatchObject({ accountId: VENDORS, amount: 12_500_00, currency: 'GBP' })
  })

  it('pays the account, currency and payer chosen, the amount good in any currency', async () => {
    // Arrange
    const { user, press } = setup(payIntoAcme)
    await press('Simulate inbound payment')
    await user.click(screen.getByRole('combobox', { name: 'Account' }))
    await user.click(await screen.findByRole('option', { name: 'Clients' }))
    await user.click(screen.getByRole('combobox', { name: 'Currency' }))
    await user.click(await screen.findByRole('option', { name: 'JPY · Japanese yen' }))
    await user.clear(screen.getByRole('textbox', { name: 'Payer' }))
    await user.type(screen.getByRole('textbox', { name: 'Payer' }), 'Hollis Retail plc')

    // Act
    await press('Pay in')

    // Assert
    expect(await screen.findByText('JP¥12,500 received from Hollis Retail plc')).toBeTruthy()
    expect(read().transactions.at(-1)).toMatchObject({ accountId: CLIENTS, amount: 12_500, currency: 'JPY' })
  })

  it('says what is wrong with an amount, and pays nothing', async () => {
    // Arrange
    const lines = read().transactions.length
    const { user, press } = setup(payIntoAcme)
    await press('Simulate inbound payment')
    await user.clear(screen.getByRole('textbox', { name: 'Amount' }))

    // Act
    await press('Pay in')

    // Assert
    expect(await screen.findByText('Enter an amount, like 25,000.00')).toBeTruthy()
    expect(read().transactions).toHaveLength(lines)
  })

  it('isn’t offered where there is no live account to pay into', async () => {
    // Act
    setup(<PaymentsControl entityId={DELTA} onDone={() => {}} />)

    // Assert
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Simulate inbound payment' })).toBeNull())
  })
})

describe('Reset demo data', () => {
  it('asks first, with focus on Cancel so Enter can’t wipe the data by accident', async () => {
    // Arrange
    const { container, press } = setup(resetDemo)

    // Act
    await press('Reset demo data')

    // Assert
    expect(screen.getByRole('group', { name: 'Reset all demo data?' })).toBeDefined()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancel' }))
    await expectNoAxeViolations(container)
  })

  it('Cancel keeps the data and puts focus back on the button', async () => {
    // Arrange
    const { press } = setup(resetDemo)
    await press('Reset demo data')

    // Act
    await press('Cancel')

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Reset demo data' }))
  })

  it('Reset reseeds the database and returns to the global dashboard', async () => {
    // Arrange
    const { press } = setup(resetDemo)
    await press('Reset demo data')

    // Act
    await press('Reset')

    // Assert
    expect(await screen.findByText('Global dashboard')).toBeDefined()
    expect(read().health.mode).toBe('healthy')
  })

  it('if the reset fails, it says so and still offers it', async () => {
    // Arrange
    server.use(http.post(api('/__demo/reset'), down))
    const { press } = setup(resetDemo)
    await press('Reset demo data')

    // Act
    await press('Reset')

    // Assert
    expect(await screen.findByText('We couldn’t reset the demo data. Try again.')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Reset' })).toBeDefined()
  })
})

describe('Console: switch between the client app and the Compliance console', () => {
  it('signed out, there is nobody to switch, so the Console card is not offered', async () => {
    // Arrange
    const { press } = setup(<DemoControls />)

    // Act
    await press('Demo')

    // Assert
    await screen.findByRole('button', { name: 'Reset demo data' })
    expect(screen.queryByRole('heading', { name: 'Console' })).toBeNull()
  })

  it('signed in, the Console card offers the other side', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const { press } = setup(<DemoControls />)

    // Act
    await press('Demo')

    // Assert
    const card = await screen.findByRole('region', { name: 'Console' })
    expect(within(card).getByRole('button', { name: 'Switch to Compliance console' })).toBeDefined()
    await expectNoAxeViolations(card)
  })

  it('switching goes to the console and closes the controls', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const { press } = setup(<DemoControls />)
    await press('Demo')

    // Act
    await press('Switch to Compliance console')

    // Assert
    expect(await screen.findByText('Compliance console')).toBeDefined()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Demo controls' })).toBeNull())
  })

  it('while the switch is under way, the button says so and can’t be pressed again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    server.use(http.post(api('/__demo/mode'), () => new Promise<never>(() => {})))
    const { press } = setup(<DemoControls />)
    await press('Demo')

    // Act
    await press('Switch to Compliance console')

    // Assert
    const button = await screen.findByRole('button', { name: 'Switching…' })
    expect(button).toHaveProperty('disabled', true)
  })

  it('if the switch fails, it says so and the controls stay open to try again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    server.use(http.post(api('/__demo/mode'), down))
    const { press } = setup(<DemoControls />)
    await press('Demo')

    // Act
    await press('Switch to Compliance console')

    // Assert
    expect(await screen.findByText('We couldn’t switch sides. Try again.')).toBeDefined()
    expect(screen.getByRole('dialog', { name: 'Demo controls' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Switch to Compliance console' })).toBeDefined()
  })
})
