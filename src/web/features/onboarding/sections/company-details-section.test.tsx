import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { reset } from '@/server/store/db'
import { seededCompanyDetails } from '@/server/seeds/companies-house'
import { handlers } from '@/server/handlers'
import { api } from '@/server/http'
import { expectNoAxeViolations } from '@/test/a11y'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { CompanyDetailsSection } from './company-details-section'
import { MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
afterEach(() => server.resetHandlers())
beforeEach(() => reset())

/** Mu Trading as the demo leaves it, picked from Companies House and saved. */
const MU_ANSWERS = seededCompanyDetails('14829377', {
  tradingName: 'Mu Trading',
  website: 'https://mutrading.co.uk',
  phoneNumber: '113 496 0712',
})

/** Mu Trading's Company details, answered, or a new entity's when `fresh`. */
async function openSection({ fresh = false } = {}) {
  await signInAs(DEMO_EMAIL.andrew)
  const application = fresh
    ? await apiClient.send(endpoints.startApplication, undefined)
    : await apiClient.send(endpoints.saveCompanyDetails, MU_ANSWERS, { params: { id: MU } })
  const view = renderApp(<CompanyDetailsSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Company details' })

  return view
}

/** A new entity's section with the United Kingdom chosen, ready to search. */
async function openSearch() {
  await openSection({ fresh: true })
  await userEvent.click(screen.getByRole('combobox', { name: 'Country of incorporation' }))
  await userEvent.click(await screen.findByRole('option', { name: 'United Kingdom' }))
}

const searchBox = () => screen.getByRole('combobox', { name: 'Find your company' })

describe('Company details', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await openSection()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows what came from Companies House, which can’t be changed here', async () => {
    // Act
    await openSection()

    // Assert
    const registered = screen.getByRole('region', { name: 'Registered details' })
    expect(within(registered).getByText('From Companies House')).toBeDefined()
    expect(within(registered).getByRole('textbox', { name: 'Legal name' })).toMatchObject({
      readOnly: true,
      value: 'MU TRADING LTD',
    })
    expect(within(registered).getByRole('textbox', { name: 'Incorporation date' })).toHaveProperty(
      'value',
      '03/03/2021',
    )
  })

  it('searching 3 or more letters lists Companies House’s matches; a dissolved one can’t be picked', async () => {
    // Arrange
    await openSearch()

    // Act
    await userEvent.type(searchBox(), 'mu t')

    // Assert
    expect(await screen.findByRole('option', { name: /MU TRADING LTD/ })).toBeDefined()
    expect(screen.getByRole('option', { name: /MU TRADING GROUP LIMITED/ }).getAttribute('aria-disabled')).toBe('true')
    expect(await screen.findByText('2 companies found')).toBeDefined()
  })

  it('fewer than 3 letters asks for more rather than searching', async () => {
    // Arrange
    await openSearch()

    // Act
    await userEvent.type(searchBox(), 'mu')

    // Assert
    expect(await screen.findByText('Type at least 3 letters to search.')).toBeDefined()
  })

  it('says when nothing matches', async () => {
    // Arrange
    await openSearch()

    // Act
    await userEvent.type(searchBox(), 'zzz')

    // Assert
    expect(await screen.findByText('No companies match “zzz”.')).toBeDefined()
  })

  it('says when Companies House can’t be searched', async () => {
    // Arrange
    await openSearch()
    server.use(
      http.get(api('/companies-house/search'), () =>
        HttpResponse.json({ title: 'Unavailable', status: 503 }, { status: 503 }),
      ),
    )

    // Act
    await userEvent.type(searchBox(), 'mu t')

    // Assert
    expect(
      await screen.findByText('We couldn’t search Companies House. Try again, or enter your details yourself.'),
    ).toBeDefined()
  })

  it('picking a company fills in its registered details', async () => {
    // Arrange
    await openSearch()
    await userEvent.type(searchBox(), 'mutrade')

    // Act
    await userEvent.click(await screen.findByRole('option', { name: /MUTRADE SOLUTIONS LTD/ }))

    // Assert
    const registered = screen.getByRole('region', { name: 'Registered details' })
    expect(within(registered).getByRole('textbox', { name: 'Registered address' })).toHaveProperty(
      'value',
      '7 Temple Quay, Bristol, BS1 6DZ, United Kingdom',
    )
  })

  it('“Enter your details yourself” makes the registered details the client’s to fill in', async () => {
    // Arrange
    await openSearch()
    await userEvent.type(searchBox(), 'zzz')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Enter your details yourself' }))

    // Assert
    const legalName = within(screen.getByRole('region', { name: 'Registered details' })).getByRole('textbox', {
      name: 'Legal name',
    })
    expect(legalName).toHaveProperty('readOnly', false)
    expect(screen.queryByRole('combobox', { name: 'Find your company' })).toBeNull()
  })

  it('entering details by hand after a pick starts them empty, so the register’s can’t be edited under its number', async () => {
    // Arrange
    await openSection()
    await userEvent.type(searchBox(), 'zzz')

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Enter your details yourself' }))

    // Assert
    const registered = screen.getByRole('region', { name: 'Registered details' })
    expect(within(registered).getByRole('textbox', { name: 'Company number' })).toMatchObject({
      readOnly: false,
      value: '',
    })
  })

  it('says it is searching while Companies House answers', async () => {
    // Arrange
    await openSearch()
    server.use(http.get(api('/companies-house/search'), () => delay('infinite')))

    // Act
    await userEvent.type(searchBox(), 'mu t')

    // Assert
    expect(await screen.findByText('Searching Companies House…')).toBeDefined()
  })

  it('a company outside the UK is entered by hand: there is no register to search', async () => {
    // Arrange
    await openSection({ fresh: true })
    await userEvent.click(screen.getByRole('combobox', { name: 'Country of incorporation' }))

    // Act
    await userEvent.click(await screen.findByRole('option', { name: 'Ireland' }))

    // Assert
    expect(screen.queryByRole('combobox', { name: 'Find your company' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Company number' })).toHaveProperty('readOnly', false)
  })

  it('unticking “Same as registered address” asks for the trading address', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('checkbox', { name: 'Same as registered address' }))

    // Assert
    expect(screen.getByRole('textbox', { name: 'Trading address' })).toBeDefined()
  })

  it('“Save and continue” with a bad website and no phone stays, and lists both to fix', async () => {
    // Arrange
    await openSection()
    const website = screen.getByRole('textbox', { name: 'Website' })
    await userEvent.clear(website)
    await userEvent.type(website, 'mutrading')
    await userEvent.clear(screen.getByRole('textbox', { name: 'Business phone' }))

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    const summary = await screen.findByRole('alert', { name: /fixing before you can continue/ })
    expect(within(summary).getByRole('heading').textContent).toBe('2 things need fixing before you can continue')
    expect(
      within(summary)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'WebsiteEnter a full web address, like https://www.example.co.uk',
      'Business phoneEnter a phone number we can reach the business on',
    ])
    expect(website.getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText(/^Page at/)).toBeNull()
  })

  it('fixing what the summary lists takes it away', async () => {
    // Arrange
    await openSection()
    await userEvent.clear(screen.getByRole('textbox', { name: 'Business phone' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))
    await screen.findByRole('alert', { name: /fixing before you can continue/ })

    // Act
    await userEvent.type(screen.getByRole('textbox', { name: 'Business phone' }), '113 496 0712')

    // Assert
    expect(screen.queryByRole('alert', { name: /fixing before you can continue/ })).toBeNull()
  })

  it('“Save and continue” with everything answered goes to the next section that isn’t complete', async () => {
    // Arrange
    await openSection()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Save and continue' }))

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/people`)).toBeDefined()
  })
})
