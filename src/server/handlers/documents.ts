import { SECTION, PROBLEM_CODE, endpoints, type DocumentsAnswers } from '@/contract'
import { withDocuments } from '@/domain/onboarding/application-saves'
import { documentUploadProblems } from '@/domain/onboarding/documents'
import { withEditable } from '../guards'
import { routeWithBody } from '../http'
import { latency } from '../latency'
import { invalidFields } from '../responses'
import type { StoredApplication } from '../store/db'
import { saveAnswers } from '../versions'

function saveDocuments(application: StoredApplication, answers: DocumentsAnswers, seen: number) {
  const badFiles = documentUploadProblems(answers)
  if (badFiles.length > 0) return invalidFields(PROBLEM_CODE.file_not_accepted, badFiles)

  return saveAnswers(application, { section: SECTION.documents, seen, saved: withDocuments(application, answers) })
}

export const documentsHandlers = [
  routeWithBody(endpoints.saveDocuments, async (answers, { id }, seen) => {
    await latency()

    return withEditable(id, (application) => saveDocuments(application, answers, seen))
  }),
]
