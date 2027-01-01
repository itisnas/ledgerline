import { endpoints, type SectionName } from '@/contract'
import { versionOf } from '@/domain/onboarding/versions'
import { apiClient } from '@/web/api/client'

const load = (id: string) => apiClient.get(endpoints.application, undefined, { id })

/** What a save of this section is sent with, having just loaded the application, as its page has. */
export async function seenSection(id: string, section: SectionName) {
  return { params: { id }, version: versionOf(await load(id), section) }
}

/** The same, for a change to one person on it. */
export async function seenPerson(id: string, personId: string) {
  const person = (await load(id)).people.find((candidate) => candidate.id === personId)
  if (!person) throw new Error(`Nobody on ${id} is ${personId}`)

  return { params: { id, personId }, version: person.version }
}
