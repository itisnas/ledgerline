import { screen } from '@testing-library/react'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL } from '@/contract'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'
import { ACME, DELTA, EPSILON } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { Can, EntityAccess, Refused } from './access'
import { Button } from './button'
import { ButtonLink } from './button-link'
import { Input } from './input'
import { MAKE_PAYMENTS, VIEW_BANKING } from '@/domain/banking/access'

const server = setupServer(...handlers)
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(async () => {
  reset()
  await signInAs(DEMO_EMAIL.andrew)
})

// Acme: Andrew is its Administrator. Epsilon: a Viewer. Delta: inactive.
const renderIn = (entityId: string, ui: React.ReactNode) =>
  renderApp(<EntityAccess entityId={entityId}>{ui}</EntityAccess>)

const NO_PAYMENTS = 'Your role (Viewer) can’t make payments.'

describe('Can', () => {
  it('leaves an action as it is for a role that may', async () => {
    // Act
    renderIn(
      ACME,
      <Can do={MAKE_PAYMENTS}>
        <Button>Pay</Button>
      </Can>,
    )

    // Assert
    const pay = await screen.findByRole('button', { name: 'Pay' })
    expect(pay.getAttribute('aria-disabled')).toBeNull()
  })

  it('keeps an action in view for a role that may not, disabled and saying why', async () => {
    // Act
    const { container } = renderIn(
      EPSILON,
      <Can do={MAKE_PAYMENTS}>
        <Button>Pay</Button>
        <ButtonLink to="/entities/$entityId/payments/new" params={{ entityId: EPSILON }}>
          New payment
        </ButtonLink>
      </Can>,
    )

    // Assert
    const pay = await screen.findByRole('button', { name: 'Pay', description: NO_PAYMENTS })
    const newPayment = screen.getByRole('button', { name: 'New payment', description: NO_PAYMENTS })
    expect([pay, newPayment].map((button) => button.getAttribute('aria-disabled'))).toEqual(['true', 'true'])
    expect(screen.queryByRole('link', { name: 'New payment' })).toBeNull()
    await expectNoAxeViolations(container)
  })

  it('shows nothing on an inactive entity', async () => {
    // Act
    renderIn(
      DELTA,
      <>
        <p>History</p>
        <Can do={MAKE_PAYMENTS}>
          <Button>Pay</Button>
        </Can>
      </>,
    )

    // Assert
    await screen.findByText('History')
    expect(screen.queryByRole('button', { name: 'Pay' })).toBeNull()
  })

  it('hides, rather than disables, when asked to', async () => {
    // Act
    renderIn(
      EPSILON,
      <>
        <p>Users</p>
        <Can do={MAKE_PAYMENTS} otherwise="hide">
          <Button>Pay</Button>
        </Can>
      </>,
    )

    // Assert
    await screen.findByText('Users')
    expect(screen.queryByRole('button', { name: 'Pay' })).toBeNull()
  })

  it('turns a form read-only: fields shown but not editable, its actions still reachable to say why', async () => {
    // Act
    renderIn(
      EPSILON,
      <Can do={MAKE_PAYMENTS} otherwise="read">
        <Input aria-label="Reference" defaultValue="INV-1" />
        <Button>Save</Button>
      </Can>,
    )

    // Assert
    const reference = await screen.findByRole('textbox', { name: 'Reference' })
    const save = screen.getByRole('button', { name: 'Save', description: NO_PAYMENTS })
    // Read-only, not disabled: both stay in the tab order, so the field can be read and the button can say why.
    expect([reference.matches(':read-only'), reference.matches(':disabled')]).toEqual([true, false])
    expect([save.getAttribute('aria-disabled'), save.matches(':disabled')]).toEqual(['true', false])
  })

  it('shows an inactive entity’s form read-only, as its history is', async () => {
    // Act
    renderIn(
      DELTA,
      <Can do={MAKE_PAYMENTS} otherwise="read">
        <Input aria-label="Reference" defaultValue="INV-1" />
      </Can>,
    )

    // Assert
    expect((await screen.findByRole('textbox', { name: 'Reference' })).matches(':read-only')).toBe(true)
  })

  it('lets the stricter answer win when nested', async () => {
    // Act
    renderIn(
      EPSILON,
      <Can do={MAKE_PAYMENTS}>
        <Can do={VIEW_BANKING}>
          <Button>Pay</Button>
        </Can>
      </Can>,
    )

    // Assert
    expect(await screen.findByRole('button', { name: 'Pay', description: NO_PAYMENTS })).toBeDefined()
  })
})

describe('Refused', () => {
  it('disables what isn’t built yet, saying so', async () => {
    // Act
    renderIn(
      ACME,
      <Refused reason="Arrives soon.">
        <Button>Request</Button>
      </Refused>,
    )

    // Assert
    expect(await screen.findByRole('button', { name: 'Request', description: 'Arrives soon.' })).toBeDefined()
  })

  it('gives the role’s reason first, when the role can’t either', async () => {
    // Act
    renderIn(
      EPSILON,
      <Can do={MAKE_PAYMENTS}>
        <Refused reason="Arrives soon.">
          <Button>Pay</Button>
        </Refused>
      </Can>,
    )

    // Assert
    expect(await screen.findByRole('button', { name: 'Pay', description: NO_PAYMENTS })).toBeDefined()
  })
})
