import { endpoints, type DeclarationsAnswers } from '@/contract'
import { withDeclarations } from '@/domain/application-saves'
import { sectionsLeft, submitted } from '@/domain/applications'
import { withEditable } from '../guards'
import { latency, route, routeWithBody } from '../http'
import { problem } from '../responses'
import { saveSection } from '../store/applications'
import type { StoredApplication } from '../store/db'

const inEnglish = new Intl.ListFormat('en-GB', { type: 'conjunction' })

const saveDeclarations = (application: StoredApplication, answers: DeclarationsAnswers) =>
  saveSection(application.id, (stored) => withDeclarations(stored, answers))

function submit(application: StoredApplication) {
  const left = sectionsLeft(application)
  if (left.length > 0) return problem(422, 'Finish every section first', { detail: `Complete ${inEnglish.format(left)} first.` })

  return saveSection(application.id, (stored) => submitted(stored, new Date().toISOString()))
}

export const declarationsHandlers = [
  routeWithBody(endpoints.saveDeclarations, async (answers, { id }) => {
    await latency()

    return withEditable(id, (application) => saveDeclarations(application, answers))
  }),

  route(endpoints.submitApplication, async ({ id }) => {
    await latency()

    return withEditable(id, submit)
  }),
]
