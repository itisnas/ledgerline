import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { balanceEstimate } from '@/domain/banking/balances'
import { SEED_ACCOUNTS } from '@/server/seeds/banking'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { currencyCount, maskedIban } from '@/web/lib/format'
import { formatAmount } from '@/web/lib/money'
import { DesignSystemPage } from './design-system'

/** The page once its slowest panel has arrived. */
async function openPage() {
  const { container } = renderApp(<DesignSystemPage />)
  const slowest = await screen.findByRole('region', { name: 'Arrives at 1,100ms' })
  await waitFor(() => expect(slowest.getAttribute('aria-busy')).toBe('false'))

  return container
}

const section = (name: string) => within(screen.getByRole('region', { name }))

describe('the design-system page', () => {
  it('has no accessibility violations', async () => {
    // Act
    const container = await openPage()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows the drawings’ colours and the two half-pixel text sizes with the other tokens', async () => {
    // Act
    await openPage()

    // Assert
    expect(section('Colour tokens').getByText('ID card photo')).toBeTruthy()
    expect(section('Colour tokens').getByText('portrait face')).toBeTruthy()
    expect(section('Typography').getByText('Small controls')).toBeTruthy()
    expect(section('Typography').getByText('Tags, menu labels')).toBeTruthy()
  })

  it('shows a text field in every state', async () => {
    // Act
    await openPage()

    // Assert
    const fields = section('Form controls')
    expect(fields.getByRole('textbox', { name: 'Default' })).toBeTruthy()
    expect(fields.getByRole('textbox', { name: 'Focus' })).toBeTruthy()
    expect(fields.getByRole('textbox', { name: 'Error', description: /checksum is invalid/ })).toBeTruthy()
    expect(fields.getByRole<HTMLInputElement>('textbox', { name: 'Disabled' }).disabled).toBe(true)
    expect(fields.getByRole<HTMLInputElement>('textbox', { name: 'Read-only' }).readOnly).toBe(true)
  })

  it('shows the select, checkbox and radio cards in every state', async () => {
    // Act
    await openPage()

    // Assert
    const fields = section('Form controls')
    for (const state of ['Default', 'Small', 'Nothing chosen', 'Focus', 'Error', 'Disabled'])
      expect(fields.getByRole('combobox', { name: `Select, ${state.toLowerCase()}` })).toBeTruthy()

    const checkboxes = within(fields.getByRole('group', { name: 'Checkbox' }))
    for (const state of ['Off', 'On', 'Focus', 'Error', 'Disabled', 'Disabled, on'])
      expect(checkboxes.getByRole('checkbox', { name: state })).toBeTruthy()

    for (const look of ['Radio cards', 'Radio cards, compact', 'Radio rows', 'Radio cards, disabled'])
      expect(fields.getByRole('radiogroup', { name: look })).toBeTruthy()
    expect(fields.getByRole('radiogroup', { name: 'Radio rows, error', description: 'Choose a reason' })).toBeTruthy()
    expect(fields.getByRole('group', { name: 'Role, error', description: 'Choose a role' })).toBeTruthy()
  })

  it('switches a tab', async () => {
    // Arrange
    const user = userEvent.setup()
    await openPage()
    const fields = section('Form controls')

    // Act
    await user.click(fields.getByRole('tab', { name: 'Drafts 2' }))

    // Assert
    expect(fields.getByRole('tabpanel', { name: 'Drafts 2' })).toBeTruthy()
  })

  it('switches a segment', async () => {
    // Arrange
    const user = userEvent.setup()
    await openPage()
    const roles = within(section('Form controls').getByRole('group', { name: 'Role' }))

    // Act
    await user.click(roles.getByRole('button', { name: 'Approver' }))

    // Assert
    expect(roles.getByRole('button', { name: 'Approver', pressed: true })).toBeTruthy()
  })

  it('shows account cards live and loading, without asking the API', async () => {
    // Act: nobody is signed in, so a card that asked for its account would fail
    await openPage()

    // Assert
    const cards = section('Account cards')
    for (const name of ['Vendors', 'Contractors', 'Clients', 'Safeguarding']) {
      const seeded = SEED_ACCOUNTS.find((account) => account.name === name)
      if (!seeded) throw new Error(`No seeded account is called ${name}`)

      const card = within(cards.getByRole('article', { name }))
      expect(card.getByRole('link', { name }).getAttribute('href')).toBe(
        `/entities/${seeded.entityId}/accounts/${seeded.id}`,
      )
      expect(card.getByText(currencyCount(seeded.balances.length))).toBeTruthy()
      expect(card.getByText(formatAmount(balanceEstimate(seeded.balances, 'GBP'), 'GBP'))).toBeTruthy()
      expect(card.getByText(maskedIban(seeded.iban))).toBeTruthy()
    }
    expect(cards.getByRole('region', { name: 'Account card, loading' }).getAttribute('aria-busy')).toBe('true')
  })

  it('shows the preview account card, with no bank details', async () => {
    // Act
    await openPage()

    // Assert
    const card = within(section('Account cards').getByRole('article', { name: 'Main account' }))
    expect(card.getByText('Sample')).toBeTruthy()
    expect(card.getByText('48,200.00')).toBeTruthy()
    expect(card.getByText('Your IBAN is issued when you’re live.')).toBeTruthy()
    expect(card.queryByRole('button')).toBeNull()
  })

  it('sorts the console table', async () => {
    // Arrange
    const user = userEvent.setup()
    await openPage()
    const table = within(section('Tables').getByRole('table', { name: 'Sortable' }))

    // Act
    await user.click(table.getByRole('button', { name: 'ID' }))

    // Assert
    expect(table.getByRole('columnheader', { name: 'ID' }).getAttribute('aria-sort')).toBe('ascending')
  })

  describe.each([
    ['Dialog', 'dialog', 'Request information'],
    ['Alert dialog', 'alertdialog', 'Submit Mu Trading’s application?'],
    ['Side sheet', 'dialog', 'Side sheet'],
    ['Drawer', 'dialog', 'Drawer'],
    ['Navigation sheet', 'dialog', 'Navigation'],
  ])('the %s', (trigger, role, name) => {
    it('opens with no accessibility violations', async () => {
      // Arrange
      const user = userEvent.setup()
      await openPage()

      // Act
      await user.click(section('Overlays').getByRole('button', { name: trigger }))

      // Assert
      await expectNoAxeViolations(await screen.findByRole(role, { name }))
    })

    it('gives focus back once closed', async () => {
      // Arrange
      const user = userEvent.setup()
      await openPage()
      const button = section('Overlays').getByRole('button', { name: trigger })
      await user.click(button)
      await screen.findByRole(role, { name })

      // Act
      await user.keyboard('{Escape}')

      // Assert
      await waitFor(() => expect(screen.queryByRole(role, { name })).toBeNull())
      await waitFor(() => expect(document.activeElement).toBe(button))
    })
  })

  it('shows each tooltip as focus reaches its button', async () => {
    // Arrange
    const user = userEvent.setup()
    await openPage()
    const overlays = section('Overlays')
    await user.click(overlays.getByRole('button', { name: 'Navigation sheet' }))
    await user.click(await screen.findByRole('button', { name: 'Close' }))
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Navigation sheet'))

    for (const words of ['New sub-account', 'Payments', 'Your role (Viewer) can’t make payments.']) {
      // Act
      await user.tab()

      // Assert
      await waitFor(() => expect(screen.getByRole('tooltip').textContent).toBe(words))
    }
  })
})
