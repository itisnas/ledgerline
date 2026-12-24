import { expect, test } from '@playwright/test'
import { boxOf } from '../support/layout.ts'
import { LAMBDA } from '@/server/seeds/entity-ids'

test('the client-money choice lines up with the licence field beside it, its options inset 2px (canvas OnbS1Type)', async ({
  page,
}) => {
  // Act
  await page.goto(`/onboarding/${LAMBDA}/entity-type`)

  // Assert
  const choice = page.getByRole('group', { name: 'Do you hold client money?' })
  const track = await boxOf(choice)
  const option = await boxOf(choice.getByRole('button', { name: 'Yes, safeguarded' }))
  const licence = await boxOf(page.getByRole('textbox', { name: 'Licence or firm reference number' }))
  expect([track.y, track.height]).toEqual([licence.y, licence.height])
  expect(option.y - track.y).toBe(2)
  expect(track.y + track.height - (option.y + option.height)).toBe(2)
})
