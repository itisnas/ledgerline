import { act, screen, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { EntityTypeSection } from './entity-type-section'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

/** Timers still run by themselves, and a test can also move them on, past an autosave or a slow answer. */
const holdTimers = () => vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true })

/** Saving fails until the test ends, as when the backend is down. */
function failSaves() {
  server.use(http.put(api('/applications/:id/sections/entity-type'), () => unavailable('Unavailable')))
}

const savedJustNow = /^Last saved \d\d:\d\d$/

async function setup(id = MU) {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const { user, container } = renderApp(<EntityTypeSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Entity type' })

  const business = (name: string) => screen.getByRole('radio', { name: new RegExp(`^${name}`) })
  const choose = (name: string) => user.click(business(name))
  const save = () => user.click(screen.getByRole('button', { name: 'Save and continue' }))
  const leave = () => user.click(screen.getByRole('link', { name: 'Back to application overview' }))
  const toFix = async () => within(await screen.findByRole('alert', { name: /fixing before you can continue/ }))

  return { user, container, business, choose, save, leave, toFix }
}

describe('Entity type section', () => {
  it('has no accessibility violations', async () => {
    // Act
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('frames the form: back link, section, entity, what it asks and when it was saved', async () => {
    // Act
    const { business } = await setup()

    // Assert
    expect(screen.getByRole('link', { name: 'Back to application overview' }).getAttribute('href')).toBe(
      `/onboarding/${MU}`,
    )
    expect(screen.getByText('Section 1 of 7 · Mu Trading')).toBeDefined()
    expect(screen.getByRole('radiogroup', { name: 'What kind of business is Mu Trading?' })).toBeDefined()
    expect(business('Private limited company').getAttribute('aria-checked')).toBe('true')
    expect(screen.getByRole('status').textContent).toBe('Last saved 11/12/26 at 15:02')
  })

  it('says a later change checks People and Documents again', async () => {
    // Act
    await setup()

    // Assert
    expect(
      screen.getByText('Changing this later checks People and Documents again against the new type.'),
    ).toBeDefined()
  })

  it('a fintech also gives its licence, as Lambda Pay has', async () => {
    // Act
    await setup(LAMBDA)

    // Assert
    const licence = screen.getByRole('region', { name: 'Your licence' })
    expect(within(licence).getByRole('combobox', { name: 'Licence type' }).textContent).toContain(
      'Payment institution (PSP)',
    )
    expect(within(licence).getByRole('combobox', { name: 'Regulator' }).textContent).toContain(
      'Financial Conduct Authority (UK)',
    )
    expect(within(licence).getByRole('textbox', { name: 'Licence or firm reference number' })).toHaveProperty(
      'value',
      '931452',
    )
    expect(within(licence).getByRole('button', { name: 'Yes, safeguarded' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('choosing a fund asks for its administrator and investors, and drops the licence questions', async () => {
    // Arrange
    const { choose } = await setup(LAMBDA)

    // Act
    await choose('Fund or holding company')

    // Assert
    const fund = screen.getByRole('region', { name: 'Your fund' })
    expect(within(fund).getByRole('textbox', { name: 'Fund administrator' })).toBeDefined()
    expect(within(fund).getByRole('group', { name: 'Who invests in it?' })).toBeDefined()
    expect(screen.queryByRole('region', { name: 'Your licence' })).toBeNull()
  })

  it('saves an answer on its own, and says when', async () => {
    // Arrange
    const { choose } = await setup()

    // Act
    await choose('Sole trader')

    // Assert
    expect(await screen.findByText(savedJustNow)).toBeDefined()
  })

  it('“Save and continue” goes to the next section that isn’t complete', async () => {
    // Arrange
    const { choose, save } = await setup()
    await choose('Sole trader')

    // Act
    await save()

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/company-details`)).toBeDefined()
  })

  it('“Save and exit” goes back to the overview', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('button', { name: 'Save and exit' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
  })

  it('says when a change couldn’t be saved', async () => {
    // Arrange
    const { choose } = await setup()
    failSaves()

    // Act
    await choose('Sole trader')

    // Assert
    expect(await screen.findByText('Couldn’t save your changes')).toBeDefined()
  })

  it('a failed save stays failed until the answers change, rather than retrying in a loop', async () => {
    // Arrange
    const { choose } = await setup()
    holdTimers()
    let attempts = 0
    server.use(
      // Takes a moment, as the real API does, so the page sees the save in flight.
      http.put(api('/applications/:id/sections/entity-type'), async () => {
        attempts += 1
        await delay(100)

        return unavailable('Unavailable')
      }),
    )

    // Act
    await choose('Sole trader')

    // Assert
    await screen.findByText('Couldn’t save your changes')
    await act(() => vi.advanceTimersByTimeAsync(2000)) // time for two more autosaves
    expect(attempts).toBe(1)
    expect(screen.getByRole('status').textContent).toBe('Couldn’t save your changes')
  })

  it('“Save and continue” with answers missing stays, and says what to fix', async () => {
    // Arrange
    const { choose, save, toFix } = await setup()
    await choose('Fintech')

    // Act
    await save()

    // Assert
    const summary = await toFix()
    expect(summary.getByRole('heading', { name: '4 things need fixing before you can continue' })).toBeDefined()
    expect(document.activeElement).toBe(screen.getByRole('alert', { name: /fixing before you can continue/ }))
    expect(screen.getByRole('combobox', { name: 'Licence type' }).getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText(/^Page at/)).toBeNull()
  })

  it('a question answered with buttons is described by its error', async () => {
    // Arrange
    const { choose, save } = await setup()
    await choose('Fintech')

    // Act
    await save()

    // Assert
    expect(
      await screen.findByRole('group', {
        name: 'Do you hold client money?',
        description: 'Say whether you hold client money',
      }),
    ).toBeDefined()
  })

  it('a link in the error summary puts the cursor in its field', async () => {
    // Arrange
    const { user, choose, save, toFix } = await setup()
    await choose('Fintech')
    await save()
    const summary = await toFix()

    // Act
    await user.click(summary.getByRole('link', { name: /Licence or firm reference number/ }))

    // Assert
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Licence or firm reference number' }))
  })

  it('“Save and continue” during a slow autosave keeps the newer answers', async () => {
    // Arrange: the first save is slow, so it would land after the one the button sends.
    const { choose, save } = await setup()
    holdTimers()
    let saves = 0
    server.use(
      http.put(api('/applications/:id/sections/entity-type'), async () => {
        saves += 1
        if (saves === 1) await delay(600)
      }),
    )
    await choose('Sole trader')
    await screen.findByText('Saving…')
    await choose('LLP or partnership')

    // Act
    await save()

    // Assert
    await screen.findByText(`Page at /onboarding/${MU}/company-details`)
    await act(() => vi.advanceTimersByTimeAsync(800)) // past the slow save's answer
    const saved = await apiClient.get(endpoints.application, undefined, { id: MU })
    expect(saved.kind).toBe('LLP or partnership')
  })

  it('leaving with unsaved changes asks first, counting the answers changed', async () => {
    // Arrange
    const { choose, leave } = await setup()
    failSaves()
    await choose('Sole trader')

    // Act
    await leave()

    // Assert
    const dialog = await screen.findByRole('alertdialog', { name: 'Leave without saving?' })
    expect(dialog.textContent).toContain('You’ve changed 1 answer in Entity type since it was last saved.')
  })

  it('switching a fintech to a company counts as one changed answer, not one per dropped licence detail', async () => {
    // Arrange
    const { choose, leave } = await setup(LAMBDA)
    failSaves()
    await choose('Private limited company')

    // Act
    await leave()

    // Assert
    const dialog = await screen.findByRole('alertdialog', { name: 'Leave without saving?' })
    expect(dialog.textContent).toContain('You’ve changed 1 answer in Entity type')
  })

  it('“Stay on this page” stays', async () => {
    // Arrange
    const { user, choose, leave } = await setup()
    failSaves()
    await choose('Sole trader')
    await leave()

    // Act
    await user.click(await screen.findByRole('button', { name: 'Stay on this page' }))

    // Assert
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: 'Entity type' })).toBeDefined()
  })

  it('“Leave without saving” leaves', async () => {
    // Arrange
    const { user, choose, leave } = await setup()
    failSaves()
    await choose('Sole trader')
    await leave()

    // Act
    await user.click(await screen.findByRole('button', { name: 'Leave without saving' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
  })

  it('“Save and leave” saves, then leaves', async () => {
    // Arrange
    const { user, choose, leave } = await setup()
    failSaves()
    await choose('Sole trader')
    await leave()
    server.resetHandlers()

    // Act
    await user.click(await screen.findByRole('button', { name: 'Save and leave' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}`)).toBeDefined()
    const saved = await apiClient.get(endpoints.application, undefined, { id: MU })
    expect(saved.kind).toBe('Sole trader')
  })
})
