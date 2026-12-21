import axe from 'axe-core'
import { expect } from 'vitest'

/** Fails the test with axe's own messages if the rendered markup has accessibility violations. */
export async function expectNoAxeViolations(container: Element) {
  const { violations } = await axe.run(container)
  expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([])
}
