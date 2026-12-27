import { screen, within } from '@testing-library/react'
import { delay, http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { apiClient } from '@/web/api/client'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { seededCompanyDetails } from '@/server/seeds/companies-house'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { CompanyDetailsSection } from './company-details-section'
import { MU } from '@/server/seeds/entity-ids'

const server = startMockServer()

/** Mu Trading as the demo leaves it, picked from Companies House and saved. */
const MU_ANSWERS = seededCompanyDetails('14829377', {
  tradingName: 'Mu Trading',
  website: 'https://mutrading.co.uk',
  phoneNumber: '113 496 0712',
})

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
  await apiClient.send(endpoints.saveCompanyDetails, MU_ANSWERS, { params: { id: MU } })
})

/** A new entity, with nothing answered yet. */
const startEntity = async () => (await apiClient.send(endpoints.startApplication, undefined)).id

/** An application's Company details: Mu Trading's, answered, unless another is named. */
async function setup(id = MU) {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const { user, container } = renderApp(<CompanyDetailsSection application={application} />)
  await screen.findByRole('heading', { level: 1, name: 'Company details' })

  const chooseCountry = async (country: string) => {
    await user.click(screen.getByRole('combobox', { name: 'Country of incorporation' }))
    await user.click(await screen.findByRole('option', { name: country }))
  }
  const search = (name: string) => user.type(screen.getByRole('combobox', { name: 'Find your company' }), name)
  const registered = () => within(screen.getByRole('region', { name: 'Registered details' }))
  const save = () => user.click(screen.getByRole('button', { name: 'Save and continue' }))
  const toFix = async () => within(await screen.findByRole('alert', { name: /fixing before you can continue/ }))

  return { user, container, chooseCountry, search, registered, save, toFix }
}

describe('Company details', () => {
  it('has no accessibility violations', async () => {
    // Arrange
    const { container } = await setup()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows what came from Companies House, which can’t be changed here', async () => {
    // Act
    const { registered } = await setup()

    // Assert
    expect(registered().getByText('From Companies House')).toBeDefined()
    expect(registered().getByRole('textbox', { name: 'Legal name' })).toMatchObject({
      readOnly: true,
      value: 'MU TRADING LTD',
    })
    expect(registered().getByRole('textbox', { name: 'Incorporation date' })).toHaveProperty('value', '03/03/2021')
  })

  it('searching 3 or more letters lists Companies House’s matches; a dissolved one can’t be picked', async () => {
    // Arrange
    const { chooseCountry, search } = await setup(await startEntity())
    await chooseCountry('United Kingdom')

    // Act
    await search('mu t')

    // Assert
    expect(await screen.findByRole('option', { name: /MU TRADING LTD/ })).toBeDefined()
    expect(screen.getByRole('option', { name: /MU TRADING GROUP LIMITED/ }).getAttribute('aria-disabled')).toBe('true')
    expect(await screen.findByText('2 companies found')).toBeDefined()
  })

  it('fewer than 3 letters asks for more rather than searching', async () => {
    // Arrange
    const { chooseCountry, search } = await setup(await startEntity())
    await chooseCountry('United Kingdom')

    // Act
    await search('mu')

    // Assert
    expect(await screen.findByText('Type at least 3 letters to search.')).toBeDefined()
  })

  it('says when nothing matches', async () => {
    // Arrange
    const { chooseCountry, search } = await setup(await startEntity())
    await chooseCountry('United Kingdom')

    // Act
    await search('zzz')

    // Assert
    expect(await screen.findByText('No companies match “zzz”.')).toBeDefined()
  })

  it('says when Companies House can’t be searched', async () => {
    // Arrange
    const { chooseCountry, search } = await setup(await startEntity())
    await chooseCountry('United Kingdom')
    server.use(http.get(api('/companies-house/search'), () => unavailable('Unavailable')))

    // Act
    await search('mu t')

    // Assert
    expect(
      await screen.findByText('We couldn’t search Companies House. Try again, or enter your details yourself.'),
    ).toBeDefined()
  })

  it('picking a company fills in its registered details', async () => {
    // Arrange
    const { user, chooseCountry, search, registered } = await setup(await startEntity())
    await chooseCountry('United Kingdom')
    await search('mutrade')

    // Act
    await user.click(await screen.findByRole('option', { name: /MUTRADE SOLUTIONS LTD/ }))

    // Assert
    expect(registered().getByRole('textbox', { name: 'Registered address' })).toHaveProperty(
      'value',
      '7 Temple Quay, Bristol, BS1 6DZ, United Kingdom',
    )
  })

  it('“Enter your details yourself” makes the registered details the client’s to fill in', async () => {
    // Arrange
    const { user, chooseCountry, search, registered } = await setup(await startEntity())
    await chooseCountry('United Kingdom')
    await search('zzz')

    // Act
    await user.click(await screen.findByRole('button', { name: 'Enter your details yourself' }))

    // Assert
    const legalName = registered().getByRole('textbox', { name: 'Legal name' })
    expect(legalName).toHaveProperty('readOnly', false)
    expect(screen.queryByRole('combobox', { name: 'Find your company' })).toBeNull()
  })

  it('entering details by hand after a pick starts them empty, so the register’s can’t be edited under its number', async () => {
    // Arrange
    const { user, search, registered } = await setup()
    await search('zzz')

    // Act
    await user.click(await screen.findByRole('button', { name: 'Enter your details yourself' }))

    // Assert
    expect(registered().getByRole('textbox', { name: 'Company number' })).toMatchObject({
      readOnly: false,
      value: '',
    })
  })

  it('says it is searching while Companies House answers', async () => {
    // Arrange
    const { chooseCountry, search } = await setup(await startEntity())
    await chooseCountry('United Kingdom')
    server.use(http.get(api('/companies-house/search'), () => delay('infinite')))

    // Act
    await search('mu t')

    // Assert
    expect(await screen.findByText('Searching Companies House…')).toBeDefined()
  })

  it('a company outside the UK is entered by hand: there is no register to search', async () => {
    // Arrange
    const { chooseCountry } = await setup(await startEntity())

    // Act
    await chooseCountry('Ireland')

    // Assert
    expect(screen.queryByRole('combobox', { name: 'Find your company' })).toBeNull()
    expect(screen.getByRole('textbox', { name: 'Company number' })).toHaveProperty('readOnly', false)
  })

  it('unticking “Same as registered address” asks for the trading address', async () => {
    // Arrange
    const { user } = await setup()

    // Act
    await user.click(screen.getByRole('checkbox', { name: 'Same as registered address' }))

    // Assert
    expect(screen.getByRole('textbox', { name: 'Trading address' })).toBeDefined()
  })

  it('“Save and continue” with a bad website and no phone stays, and lists both to fix', async () => {
    // Arrange
    const { user, save, toFix } = await setup()
    const website = screen.getByRole('textbox', { name: 'Website' })
    await user.clear(website)
    await user.type(website, 'mutrading')
    await user.clear(screen.getByRole('textbox', { name: 'Business phone' }))

    // Act
    await save()

    // Assert
    const summary = await toFix()
    expect(summary.getByRole('heading').textContent).toBe('2 things need fixing before you can continue')
    expect(summary.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'WebsiteEnter a full web address, like https://www.example.co.uk',
      'Business phoneEnter a phone number we can reach the business on',
    ])
    expect(website.getAttribute('aria-invalid')).toBe('true')
    expect(screen.queryByText(/^Page at/)).toBeNull()
  })

  it('fixing what the summary lists takes it away', async () => {
    // Arrange
    const { user, save, toFix } = await setup()
    await user.clear(screen.getByRole('textbox', { name: 'Business phone' }))
    await save()
    await toFix()

    // Act
    await user.type(screen.getByRole('textbox', { name: 'Business phone' }), '113 496 0712')

    // Assert
    expect(screen.queryByRole('alert', { name: /fixing before you can continue/ })).toBeNull()
  })

  it('“Save and continue” with everything answered goes to the next section that isn’t complete', async () => {
    // Arrange
    const { save } = await setup()

    // Act
    await save()

    // Assert
    expect(await screen.findByText(`Page at /onboarding/${MU}/people`)).toBeDefined()
  })
})
