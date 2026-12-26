import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints } from '@/contract'
import { api } from '@/server/http'
import { KAPPA, LAMBDA, MU, NU } from '@/server/seeds/entity-ids'
import { ANDREW_PERSON, BEN, DANIEL, KENJI } from '@/server/seeds/person-ids'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { startApp } from '@/test/start-app'
import { apiClient } from '@/web/api/client'

const server = startMockServer()

describe('as a client', () => {
  beforeEach(async () => {
    await signInAs(DEMO_EMAIL.andrew)
  })

  it.each([
    ['a person', MU, KENJI, 'Edit Kenji Mori'],
    ['a new person', MU, 'new', 'Add person'],
    // More information needed, so it can be changed.
    ['a person compliance asked about', LAMBDA, DANIEL, 'Edit Daniel Osei'],
  ])(
    'the People section opens the drawer its address holds, %s, as after a reload',
    async (_, appId, person, title) => {
      // Act
      startApp(`/onboarding/${appId}/people?person=${person}`)

      // Assert
      expect(await screen.findByRole('dialog', { name: title })).toBeTruthy()
    },
  )

  it.each([
    ['nobody on the application', MU, 'typo'],
    ['someone on another application', MU, DANIEL],
    ['a number', MU, '42'],
    ['a person, once it is with compliance', KAPPA, ANDREW_PERSON],
    ['a new person, once it is with compliance', KAPPA, 'new'],
    ['a new person, once it was rejected', NU, 'new'],
  ])('a People section whose address names %s opens without a drawer', async (_, appId, person) => {
    // Act
    startApp(`/onboarding/${appId}/people?person=${person}`)

    // Assert
    expect(await screen.findByRole('article', { name: 'Andrew Mensah' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('“Add person” puts its drawer in the address', async () => {
    // Arrange
    const { address } = startApp(`/onboarding/${MU}/people`)

    // Act
    await userEvent.click(await screen.findByRole('button', { name: 'Add person' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Add person' })).toBeTruthy()
    expect(address()).toBe(`/onboarding/${MU}/people?person=new`)
  })

  it('editing someone puts their id in the address', async () => {
    // Arrange
    const { address } = startApp(`/onboarding/${MU}/people`)
    await userEvent.click(await screen.findByRole('button', { name: 'More for Kenji Mori' }))

    // Act
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    // Assert
    expect(await screen.findByRole('dialog', { name: 'Edit Kenji Mori' })).toBeTruthy()
    expect(address()).toBe(`/onboarding/${MU}/people?person=${KENJI}`)
  })

  it.each([
    [KENJI, 'Cancel', 'More for Kenji Mori'],
    [KENJI, 'Save changes', 'More for Kenji Mori'],
    ['new', 'Close', 'Add person'],
  ])(
    'leaving a linked drawer, %s, with “%s” clears the address and focuses its button',
    async (person, leave, button) => {
      // Arrange
      const { address } = startApp(`/onboarding/${MU}/people?person=${person}`)
      const drawer = within(await screen.findByRole('dialog'))

      // Act
      await userEvent.click(drawer.getByRole('button', { name: leave }))

      // Assert
      await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: button })))
      expect(screen.queryByRole('dialog')).toBeNull()
      expect(address()).toBe(`/onboarding/${MU}/people`)
    },
  )

  it('a link to someone since removed opens without a drawer', async () => {
    // Arrange
    await apiClient.send(endpoints.removePerson, undefined, { params: { id: MU, personId: BEN } })

    // Act
    startApp(`/onboarding/${MU}/people?person=${BEN}`)

    // Assert
    expect(await screen.findByRole('article', { name: 'Kenji Mori' })).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Back from an open drawer leaves the section', async () => {
    // Arrange
    const { goBack } = startApp(`/onboarding/${MU}`)
    await userEvent.click(await screen.findByRole('link', { name: 'Continue People' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add person' }))
    await screen.findByRole('dialog', { name: 'Add person' })

    // Act
    act(goBack)

    // Assert
    expect(await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('a save that lands after Back doesn’t bring the section back', async () => {
    // Arrange: the save waits until Back has left the section
    let answerSave = () => {}
    const held = new Promise<void>((resolve) => (answerSave = resolve))
    server.use(http.put(api('/applications/:id/people/:personId'), () => held))
    const { address, goBack } = startApp(`/onboarding/${MU}`)
    await userEvent.click(await screen.findByRole('link', { name: 'Continue People' }))
    await userEvent.click(await screen.findByRole('button', { name: 'More for Kenji Mori' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))
    const drawer = within(await screen.findByRole('dialog', { name: 'Edit Kenji Mori' }))
    await userEvent.click(drawer.getByRole('button', { name: 'Save changes' }))
    act(goBack)
    await screen.findByRole('heading', { level: 1, name: 'Mu Trading' })

    // Act
    answerSave()

    // Assert: the overview has the save, and is still the page
    expect(await screen.findByText(/Last saved 15\/12\/26/)).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1, name: 'Mu Trading' })).toBeTruthy()
    expect(address()).toBe(`/onboarding/${MU}`)
  })
})
