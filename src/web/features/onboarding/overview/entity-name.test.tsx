import { useSuspenseQuery } from '@tanstack/react-query'
import { screen, waitFor } from '@testing-library/react'
import { http } from 'msw'
import { Suspense } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { unavailable } from '@/server/responses'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { seenSection } from '@/test/seen'
import { apiClient } from '@/web/api/client'
import { applicationQuery } from '../api'
import { ApplicationOverview } from './application-overview'

const server = startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const savedName = async () => (await apiClient.get(endpoints.application, undefined, { id: MU })).entityName

/** The overview as its route draws it: from the cache, so a rename reaches it. */
function Overview({ id }: { id: string }) {
  const { data } = useSuspenseQuery(applicationQuery(id))

  return <ApplicationOverview application={data} />
}

async function setup(id = MU) {
  const { user, container } = renderApp(
    <Suspense>
      <Overview id={id} />
    </Suspense>,
  )
  await screen.findByRole('heading', { level: 1 })

  const nameButton = (name: string) => screen.findByRole('button', { name, description: 'Rename' })
  const nameField = () => screen.getByRole('textbox', { name: 'Entity name' })

  /** Opens the name for editing and types over it. */
  const typeName = async (name: string) => {
    await user.click(await nameButton('Mu Trading'))
    await user.clear(nameField())
    await user.type(nameField(), name)
  }

  return { user, container, nameButton, nameField, typeName }
}

describe('The entity’s name on a Draft’s overview', () => {
  it('Enter saves the new name, and focus goes back to it', async () => {
    // Arrange
    const { user, nameButton, typeName } = await setup()
    await typeName('Mu Europe')

    // Act
    await user.keyboard('{Enter}')

    // Assert
    expect(document.activeElement).toBe(await nameButton('Mu Europe'))
    await waitFor(async () => expect(await savedName()).toBe('Mu Europe'))
  })

  it('clicking away saves the new name', async () => {
    // Arrange
    const { user, nameButton, typeName } = await setup()
    await typeName('Mu Europe')

    // Act
    await user.click(screen.getByText('What happens next'))

    // Assert
    expect(await nameButton('Mu Europe')).toBeDefined()
    await waitFor(async () => expect(await savedName()).toBe('Mu Europe'))
  })

  it.each([
    ['Escape', 'Mu Europe', '{Escape}'],
    ['a blank name', '   ', '{Enter}'],
  ])('%s keeps the old name, and focus goes back to it', async (_, typed, key) => {
    // Arrange
    const { user, nameButton, typeName } = await setup()
    await typeName(typed)

    // Act
    await user.keyboard(key)

    // Assert
    expect(document.activeElement).toBe(await nameButton('Mu Trading'))
    expect(await savedName()).toBe('Mu Trading')
  })

  it('Escape saves nothing, even when the name has a double space from Company details', async () => {
    // Arrange
    const { id } = await apiClient.send(endpoints.startApplication, undefined)
    const answers = { country: 'United Kingdom', tradingName: 'Omega  Foods' } as const
    const before = await apiClient.send(endpoints.saveCompanyDetails, answers, await seenSection(id, 'Company details'))
    const { user, nameButton } = await setup(id)
    await user.click(await nameButton('Omega Foods'))

    // Act
    await user.keyboard('{Escape}')

    // Assert
    expect(document.activeElement).toBe(await nameButton('Omega Foods'))
    expect(await apiClient.get(endpoints.application, undefined, { id })).toEqual(before)
  })

  it('goes back to the old name, and says so, when it couldn’t be saved', async () => {
    // Arrange
    server.use(http.patch(api(endpoints.updateApplication.path), () => unavailable('Unavailable')))
    const { user, nameButton, typeName } = await setup()
    await typeName('Mu Europe')

    // Act
    await user.keyboard('{Enter}')

    // Assert
    expect(await screen.findByText('We couldn’t save the new name. Try again.')).toBeDefined()
    expect(await nameButton('Mu Trading')).toBeDefined()
  })

  it('has no accessibility violations while it’s being edited', async () => {
    // Arrange
    const { user, container, nameButton } = await setup()

    // Act
    await user.click(await nameButton('Mu Trading'))

    // Assert
    await expectNoAxeViolations(container)
  })

  it('can’t be changed once compliance has seen it, even when it’s sent back', async () => {
    // Act
    await setup(LAMBDA)

    // Assert
    expect(screen.getByRole('heading', { level: 1, name: 'Lambda Pay' })).toBeDefined()
    expect(screen.queryByRole('button', { name: 'Lambda Pay' })).toBeNull()
  })
})
