import { PROBLEM_CODE, SECTION, endpoints, type DeclarationsAnswers, type Me, type SectionName } from '@/contract'
import { withDeclarations } from '@/domain/onboarding/application-saves'
import {
  isDraft,
  isSentBack,
  openRequests,
  resubmitted,
  sectionsLeft,
  submitted,
} from '@/domain/onboarding/applications'
import { SECTION_LABEL } from '@/domain/onboarding/section-names'
import { resubmittedEvent, submittedEvent } from '@/domain/compliance/audit'
import { changesSinceReview } from '@/domain/compliance/review-record'
import { withEditable } from '../guards'
import { route, routeWithBody } from '../http'
import { latency } from '../latency'
import { problem } from '../responses'
import { saveSection } from '../store/applications'
import { recordAudit } from '../store/audit'
import { openReview, reviewOf, storeResubmission } from '../store/reviews'
import type { StoredApplication } from '../store/db'
import { saveAnswers } from '../versions'

const inEnglish = new Intl.ListFormat('en-GB', { type: 'conjunction' })

/** "People and Documents" */
const inWords = (sections: SectionName[]) => inEnglish.format(sections.map((section) => SECTION_LABEL[section]))

const saveDeclarations = (application: StoredApplication, answers: DeclarationsAnswers, seen: number) =>
  saveAnswers(application, {
    section: SECTION.declarations,
    seen,
    saved: withDeclarations(application, answers),
  })

/** The 422 Submit and Resubmit both answer while any section is unfinished, naming them. */
function unfinishedSections(application: StoredApplication) {
  const left = sectionsLeft(application)
  if (left.length === 0) return undefined

  return problem(PROBLEM_CODE.sections_incomplete, { detail: `Complete ${inWords(left)} first.` })
}

function submit(application: StoredApplication, client: Me) {
  if (!isDraft(application))
    return problem(PROBLEM_CODE.application_already_sent, {
      detail: 'An application compliance sent back is resubmitted instead.',
    })

  const unfinished = unfinishedSections(application)
  if (unfinished) return unfinished

  const at = new Date().toISOString()
  const sent = saveSection(application.id, (stored) => submitted(stored, at))
  openReview(application.id)
  recordAudit({ application, by: client, at }, [submittedEvent()])

  return sent
}

function resubmit(application: StoredApplication, client: Me) {
  if (!isSentBack(application))
    return problem(PROBLEM_CODE.application_not_sent_back, {
      detail: 'Only an application compliance sent back can be resubmitted.',
    })

  const open = openRequests(application).map((request) => request.section)
  if (open.length > 0)
    return problem(PROBLEM_CODE.requests_unanswered, {
      detail: `Resolve the requests in ${inWords(open)} first.`,
    })

  // A change made while it was sent back can undo a section, e.g. a new date of birth resets that person's ID check.
  const unfinished = unfinishedSections(application)
  if (unfinished) return unfinished

  const at = new Date().toISOString()
  const sent = saveSection(application.id, (stored) => resubmitted(stored, at))
  storeResubmission(sent, at)
  recordAudit({ application, by: client, at }, [resubmittedEvent(sent, changesSinceReview(sent, reviewOf(sent.id)))])

  return sent
}

// Section 7's actions: its declarations, then submitting, and resubmitting once compliance sends it back.
export const declarationsHandlers = [
  routeWithBody(endpoints.saveDeclarations, async (answers, { id }, seen) => {
    await latency()

    return withEditable(id, (application) => saveDeclarations(application, answers, seen))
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
