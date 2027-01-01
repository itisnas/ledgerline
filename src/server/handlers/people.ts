import { PROBLEM_CODE, endpoints, type Application, type BusinessKind, type PersonDetails } from '@/contract'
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
import type { WordedCode } from '../problems'
import { invalidFields, problem } from '../responses'
import { saveSection } from '../store/applications'
import { demoSettings } from '../store/demo'
import { withEditable } from '../guards'
import { stalePerson } from '../versions'

/** A 422 naming each detail to fix, or undefined when the details are fine. */
function invalid(details: PersonDetails, business: BusinessKind | undefined) {
  const problems = personProblems(details, business)
  if (problems.length === 0) return undefined

  return invalidFields(PROBLEM_CODE.person_invalid, problems)
}

function savePeople(id: string, change: (people: TrackedPerson[]) => TrackedPerson[]) {
  return saveSection(id, (application) => withPeople(application, change(application.people)))
}

const replacing = (updated: TrackedPerson) => (people: TrackedPerson[]) =>
  people.map((person) => (person.id === updated.id ? updated : person))

function personOn(application: StoredApplication, personId: string): TrackedPerson | Response {
  return application.people.find((person) => person.id === personId) ?? problem(PROBLEM_CODE.person_not_found)
}

const addPerson = (id: string, details: PersonDetails) =>
  savePeople(id, (people) => [...people, newPerson(crypto.randomUUID(), details)])

function updatePerson(id: string, person: TrackedPerson, details: PersonDetails, seen: number) {
  const updated = withNewDetails(person, details)

  return stalePerson(person, seen, updated) ?? savePeople(id, replacing(updated))
}

function removePerson(id: string, person: TrackedPerson, seen: number) {
  if (!canRemove(person)) return problem(PROBLEM_CODE.cannot_remove_yourself)

  return (
    stalePerson(person, seen) ?? savePeople(id, (people) => people.filter((candidate) => candidate.id !== person.id))
  )
}

/** Why a link wasn't sent, as the API's code. */
const REFUSED: Record<SendRefusal, WordedCode> = {
  yourself: PROBLEM_CODE.cannot_send_yourself_id_check,
  'under way': PROBLEM_CODE.id_check_under_way,
  verified: PROBLEM_CODE.id_check_verified,
}

function sendLink(id: string, person: TrackedPerson) {
  const demo = demoSettings()
  const sent = sendIdCheck(person, { now: Date.now(), speed: demo.timeSpeed, outcome: demo.idChecks })

  return typeof sent === 'string' ? problem(REFUSED[sent]) : savePeople(id, replacing(sent))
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
