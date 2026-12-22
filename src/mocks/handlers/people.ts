import { endpoints, ID_CHECK_SECONDS, type Application, type PersonDetails } from '@/api/contract'
import { applicablePerson, peopleStatus, personProblems, type PersonField } from '@/api/people'
import { read } from '../db'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import type { StoredApplication, StoredPerson } from '../seed-applications'
import { editableApplication, saveSection, setStatus } from './application-store'
import { timeScale } from './demo'

/** A 422 naming each detail to fix, or undefined when the details are fine. */
function invalid(details: PersonDetails) {
  const problems = personProblems(details)
  if (problems.length === 0) return undefined
  return problem(422, 'Some details need fixing', { errors: Object.fromEntries(problems.map(({ field, message }) => [field, message])) })
}

/** Changes the application's people, then works out the People section's status from them. */
function savePeople(id: string, change: (people: StoredPerson[]) => StoredPerson[]) {
  return saveSection(id, (application) => {
    application.people = change(application.people)
    setStatus(application, 'People', peopleStatus(application.people))
  })
}

const replacing = (updated: StoredPerson) => (people: StoredPerson[]) => people.map((person) => (person.id === updated.id ? updated : person))

function personOn(application: StoredApplication, personId: string): StoredPerson | Response {
  return application.people.find((person) => person.id === personId) ?? problem(404, 'No such person on this application')
}

function addPerson(id: string, details: PersonDetails) {
  const person: StoredPerson = { ...applicablePerson(details), id: crypto.randomUUID(), isYou: false, idCheck: 'Not sent' }
  return savePeople(id, (people) => [...people, person])
}

/** What an ID check checks, and where its link goes: changing any of these needs a new check. Roles and shares don't. */
const CHECKED_DETAILS: PersonField[] = ['firstName', 'lastName', 'dateOfBirth', 'nationality', 'email']

/** New details. The ID check stays, unless what it checked changed; then it starts again, Not sent. */
function updatePerson(id: string, person: StoredPerson, details: PersonDetails) {
  const updated = applicablePerson(details)
  const { id: personId, isYou, idCheck, idCheckChangedAt, idCheckProblem, pendingCheck } = person
  if (CHECKED_DETAILS.some((field) => updated[field] !== person[field])) {
    return savePeople(id, replacing({ ...updated, id: personId, isYou, idCheck: 'Not sent' }))
  }
  return savePeople(id, replacing({ ...updated, id: personId, isYou, idCheck, idCheckChangedAt, idCheckProblem, pendingCheck }))
}

function removePerson(id: string, person: StoredPerson) {
  if (person.isYou) return problem(409, 'You can’t take yourself off the application')
  return savePeople(id, (people) => people.filter((candidate) => candidate.id !== person.id))
}

/** Emails the link. The check ends ID_CHECK_SECONDS later (faster at Fast time speed), as Demo controls say it should. */
function sendIdCheck(id: string, person: StoredPerson) {
  if (person.isYou) return problem(409, 'You verify your own identity in Section 5')
  if (person.idCheck === 'In progress' || person.idCheck === 'Verified') return problem(409, `This ID check is already ${person.idCheck.toLowerCase()}`)
  const db = read()
  const now = Date.now()
  const { idCheckProblem: _lastFailure, ...rest } = person
  const sent: StoredPerson = {
    ...rest,
    idCheck: 'Link sent',
    idCheckChangedAt: new Date(now).toISOString(),
    pendingCheck: { endsAt: now + (ID_CHECK_SECONDS * 1000) / timeScale(db), outcome: db.demo.idChecks === 'fail' ? 'Failed' : 'Verified' },
  }
  return savePeople(id, replacing(sent))
}

/** Runs `then` with the application and the person, or answers with why it can't. */
function withPerson(id: string, personId: string, then: (person: StoredPerson) => Response | Application) {
  const application = editableApplication(id)
  if (application instanceof Response) return application
  const person = personOn(application, personId)
  return person instanceof Response ? person : then(person)
}

export const peopleHandlers = [
  routeWithBody(endpoints.addPerson, async (details, { id }) => {
    await latency()
    const application = editableApplication(id)
    if (application instanceof Response) return application
    return invalid(details) ?? addPerson(id, details)
  }),

  routeWithBody(endpoints.updatePerson, async (details, { id, personId }) => {
    await latency()
    return withPerson(id, personId, (person) => invalid(details) ?? updatePerson(id, person, details))
  }),

  route(endpoints.removePerson, async ({ id, personId }) => {
    await latency()
    return withPerson(id, personId, (person) => removePerson(id, person))
  }),

  route(endpoints.sendIdCheck, async ({ id, personId }) => {
    await latency()
    return withPerson(id, personId, (person) => sendIdCheck(id, person))
  }),
]
