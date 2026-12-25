import { endpoints, type DeclarationsAnswers } from '@/contract'
import { withDeclarations } from '@/domain/onboarding/application-saves'
import {
  isDraft,
  isSentBack,
  openRequests,
  resubmitted,
  sectionsLeft,
  submitted,
} from '@/domain/onboarding/applications'
import { resubmittedEvent, submittedEvent } from '@/domain/compliance/audit'
import { changesSinceReview } from '@/domain/compliance/queue'
import { withEditable } from '../guards'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import { saveSection } from '../store/applications'
import { recordAudit } from '../store/audit'
import { openReview, reviewOf, storeResubmission } from '../store/reviews'
import { currentUser } from '../store/users'
import type { StoredApplication } from '../store/db'

const inEnglish = new Intl.ListFormat('en-GB', { type: 'conjunction' })

const saveDeclarations = (application: StoredApplication, answers: DeclarationsAnswers) =>
  saveSection(application.id, (stored) => withDeclarations(stored, answers))

/** The client sending the case to compliance: withEditable only lets its signed-in owner through. */
function clientName() {
  const client = currentUser()
  if (!client) throw new Error('withEditable let a signed-out user through')

  return client.name
}

/** The 422 Submit and Resubmit both answer while any section is unfinished, naming them. */
function unfinishedSections(application: StoredApplication) {
  const left = sectionsLeft(application)
  if (left.length === 0) return undefined

  return problem(422, 'Finish every section first', { detail: `Complete ${inEnglish.format(left)} first.` })
}

function submit(application: StoredApplication) {
  if (!isDraft(application))
    return problem(409, 'Already sent to compliance', {
      detail: 'An application compliance sent back is resubmitted instead.',
    })

  const unfinished = unfinishedSections(application)
  if (unfinished) return unfinished

  const at = new Date().toISOString()
  const sent = saveSection(application.id, (stored) => submitted(stored, at))
  openReview(application.id)
  recordAudit({ application, by: clientName(), at }, [submittedEvent()])

  return sent
}

function resubmit(application: StoredApplication) {
  if (!isSentBack(application))
    return problem(409, 'Not waiting on you', {
      detail: 'Only an application compliance sent back can be resubmitted.',
    })

  const open = openRequests(application).map((request) => request.section)
  if (open.length > 0)
    return problem(422, 'Answer every request first', {
      detail: `Resolve the requests in ${inEnglish.format(open)} first.`,
    })

  // A change made while it was sent back can undo a section, e.g. a new date of birth resets that person's ID check.
  const unfinished = unfinishedSections(application)
  if (unfinished) return unfinished

  const at = new Date().toISOString()
  const sent = saveSection(application.id, (stored) => resubmitted(stored, at))
  storeResubmission(sent, at)
  recordAudit({ application, by: clientName(), at }, [
    resubmittedEvent(sent, changesSinceReview(sent, reviewOf(sent.id))),
  ])

  return sent
}

// Section 7's actions: its declarations, then submitting, and resubmitting once compliance sends it back.
export const declarationsHandlers = [
  routeWithBody(endpoints.saveDeclarations, async (answers, { id }) => {
    await latency()

    return withEditable(id, (application) => saveDeclarations(application, answers))
  }),

  route(endpoints.submitApplication, async ({ id }) => {
    await latency()

    return withEditable(id, submit)
  }),

  route(endpoints.resubmitApplication, async ({ id }) => {
    await latency()

    return withEditable(id, resubmit)
  }),
]
