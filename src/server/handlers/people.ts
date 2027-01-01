import { endpoints, type Application, type BusinessKind, type PersonDetails } from '@/contract'
import {
  canRemove,
  newPerson,
  sendIdCheck,
  withNewDetails,
  type SendRefusal,
  type TrackedPerson,
} from '@/domain/onboarding/id-checks'
import { personProblems } from '@/domain/onboarding/people'
import { withPeople } from '@/domain/onboarding/application-saves'
import type { StoredApplication } from '../store/db'
import { route, routeWithBody } from '../http'
import { latency } from '../latency'
import { invalidFields, problem } from '../responses'
import { saveSection } from '../store/applications'
import { demoSettings } from '../store/demo'
import { withEditable } from '../guards'
import { stalePerson } from '../versions'

/** A 422 naming each detail to fix, or undefined when the details are fine. */
function invalid(details: PersonDetails, business: BusinessKind | undefined) {
  const problems = personProblems(details, business)
  if (problems.length === 0) return undefined

  return invalidFields('Some details need fixing', problems)
}

function savePeople(id: string, change: (people: TrackedPerson[]) => TrackedPerson[]) {
  return saveSection(id, (application) => withPeople(application, change(application.people)))
}

const replacing = (updated: TrackedPerson) => (people: TrackedPerson[]) =>
  people.map((person) => (person.id === updated.id ? updated : person))

function personOn(application: StoredApplication, personId: string): TrackedPerson | Response {
  return (
    application.people.find((person) => person.id === personId) ?? problem(404, 'No such person on this application')
  )
}

const addPerson = (id: string, details: PersonDetails) =>
  savePeople(id, (people) => [...people, newPerson(crypto.randomUUID(), details)])

function updatePerson(id: string, person: TrackedPerson, details: PersonDetails, seen: number) {
  const updated = withNewDetails(person, details)

  return stalePerson(person, seen, updated) ?? savePeople(id, replacing(updated))
}

function removePerson(id: string, person: TrackedPerson, seen: number) {
  if (!canRemove(person)) return problem(409, 'You can’t take yourself off the application')

  return (
    stalePerson(person, seen) ?? savePeople(id, (people) => people.filter((candidate) => candidate.id !== person.id))
  )
}

/** Why a link wasn't sent, in the API's words. */
const REFUSED: Record<SendRefusal, string> = {
  yourself: 'You verify your own identity in Section 5',
  'under way': 'This ID check is already in progress',
  verified: 'This ID check is already verified',
}

function sendLink(id: string, person: TrackedPerson) {
  const demo = demoSettings()
  const sent = sendIdCheck(person, { now: Date.now(), speed: demo.timeSpeed, outcome: demo.idChecks })

  return typeof sent === 'string' ? problem(409, REFUSED[sent]) : savePeople(id, replacing(sent))
}

type PersonAction = (person: TrackedPerson, application: StoredApplication) => Response | Application

/** Runs `then` with the person and their application, or answers with why it can't. */
function withPerson(id: string, personId: string, then: PersonAction) {
  return withEditable(id, (application) => {
    const person = personOn(application, personId)

    return person instanceof Response ? person : then(person, application)
  })
}

export const peopleHandlers = [
  routeWithBody(endpoints.addPerson, async (details, { id }) => {
    await latency()

    return withEditable(
      id,
      (application) => invalid(details, application.entityType.business) ?? addPerson(id, details),
    )
  }),

  routeWithBody(endpoints.updatePerson, async (details, { id, personId }, seen) => {
    await latency()

    return withPerson(
      id,
      personId,
      (person, application) =>
        invalid(details, application.entityType.business) ?? updatePerson(id, person, details, seen),
    )
  }),

  route(endpoints.removePerson, async ({ id, personId }, seen) => {
    await latency()

    return withPerson(id, personId, (person) => removePerson(id, person, seen))
  }),

  route(endpoints.sendIdCheck, async ({ id, personId }) => {
    await latency()

    return withPerson(id, personId, (person) => sendLink(id, person))
  }),
]
