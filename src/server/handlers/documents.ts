import { endpoints, type DocumentsAnswers } from '@/contract'
import { withDocuments } from '@/domain/onboarding/application-saves'
import { documentUploadProblems } from '@/domain/onboarding/documents'
import { withEditable } from '../guards'
import { routeWithBody } from '../http'
import { latency } from '../latency'
import { invalidFields } from '../responses'
import { saveSection } from '../store/applications'
import type { StoredApplication } from '../store/db'

function saveDocuments(application: StoredApplication, answers: DocumentsAnswers) {
  const badFiles = documentUploadProblems(answers)
  if (badFiles.length > 0) return invalidFields('A file can’t be uploaded', badFiles)

  return saveSection(application.id, (stored) => withDocuments(stored, answers))
}

export const documentsHandlers = [
  routeWithBody(endpoints.saveDocuments, async (answers, { id }) => {
    await latency()

    return withEditable(id, (application) => saveDocuments(application, answers))
  }),
]
