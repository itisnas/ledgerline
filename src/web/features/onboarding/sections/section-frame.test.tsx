import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { handlers } from '@/server/handlers'
import { reset } from '@/server/store/db'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { SectionPage } from './section-page'
import { KAPPA, NU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

/** An address that opens nobody's drawer. */
const NOBODY_OPEN = { openPerson: undefined, onOpenPerson: () => undefined }

/** One of Kappa Logistics' sections: it is in review, so it can only be looked at. */
async function openKappas(step: string, title: string) {
  await signInAs(DEMO_EMAIL.andrew)
  const application = await apiClient.get(endpoints.application, undefined, { id: KAPPA })
  const view = renderApp(<SectionPage application={application} step={step} {...NOBODY_OPEN} />)
  await screen.findByRole('heading', { level: 1, name: title })

  return view
}

describe('A section of an application with compliance', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await openKappas('company-details', 'Company details')

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows its answers, but typing changes none of them', async () => {
    // Arrange
    const user = userEvent.setup()
    await openKappas('company-details', 'Company details')
    const tradingName = screen.getByRole('textbox', { name: 'Trading name' })

    // Act
    await user.type(tradingName, ' Ltd')

    // Assert
    expect(screen.getByDisplayValue('Kappa Logistics')).toBe(tradingName)
    expect(screen.getByRole('checkbox', { name: 'Same as registered address' }).getAttribute('aria-disabled')).toBe(
      'true',
    )
  })

  it('opens no picker to change the country', async () => {
    // Arrange
    const user = userEvent.setup()
    await openKappas('company-details', 'Company details')

    // Act
    await user.click(screen.getByRole('combobox', { name: 'Country of incorporation' }))

    // Assert
    expect(screen.queryByRole('option', { name: 'Germany' })).toBeNull()
  })

  it('keeps its choices, but none can be picked', async () => {
    // Act
    await openKappas('business-profile', 'Business profile')

    // Assert
    const volume = screen.getByRole('radiogroup', { name: 'Expected monthly volume, in GBP' })
    expect(volume.getAttribute('aria-disabled')).toBe('true')
    expect(screen.getByRole('radio', { name: '100k–500k' }).getAttribute('aria-checked')).toBe('true')
  })

  it('has nothing to save, and says why', async () => {
    // Act
    await openKappas('people', 'People')

    // Assert
    const actions = within(screen.getByRole('region', { name: 'Page actions' }))
    expect(actions.getByText(/Read only: this application is with compliance\./)).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Save and continue' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Save and exit' })).toBeNull()
  })

  it('adds nobody: Add person opens nothing', async () => {
    // Arrange
    const user = userEvent.setup()
    await openKappas('people', 'People')

    // Act
    await user.click(screen.getByRole('button', { name: 'Add person' }))

    // Assert
    expect(screen.queryByRole('dialog', { name: 'Add person' })).toBeNull()
  })
})

describe('A section of a rejected application', () => {
  it('says it is read only because the application was rejected', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const application = await apiClient.get(endpoints.application, undefined, { id: NU })

    // Act
    renderApp(<SectionPage application={application} step="people" {...NOBODY_OPEN} />)

    // Assert
    expect(await screen.findByText(/Read only: this application was rejected\./)).toBeDefined()
  })
})
