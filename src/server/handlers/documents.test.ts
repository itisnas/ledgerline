import { describe, expect, it } from 'vitest'
import { seenSection } from '@/test/seen'
import { ApiError, apiClient } from '@/web/api/client'
import {
  DEMO_EMAIL,
  endpoints,
  MAX_UPLOAD_BYTES,
  type Application,
  type DocumentsAnswers,
  type UploadedDocument,
} from '@/contract'
import { startMockServer } from '@/test/mock-server'
import { signInAs } from '@/test/session'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'

startMockServer()

const uploaded = (name: string, size = 500_000): UploadedDocument => ({
  name,
  size,
  uploadedAt: '2026-12-15T10:00:00Z',
})

/** The certificate on the canvas's Documents board (OnbS6Docs). */
const CERTIFICATE = { name: 'certificate-of-incorporation.pdf', size: 421_888, uploadedAt: '2026-12-11T10:00:00Z' }

/** Everything a private limited company needs. */
const COMPANY_DOCUMENTS: DocumentsAnswers = {
  incorporation: CERTIFICATE,
  proofOfAddress: uploaded('utility-bill-nov-2026.pdf'),
  ownershipChart: uploaded('ownership-chart.png'),
  bankStatement: uploaded('bank-statement-nov-2026.pdf'),
}

const saveDocuments = async (answers: DocumentsAnswers, id = MU) =>
  apiClient.send(endpoints.saveDocuments, answers, await seenSection(id, 'Documents'))
const getApplication = (id = MU) => apiClient.get(endpoints.application, undefined, { id })
const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (e: ApiError) => e,
  )

const statusOf = (application: Application, section = 'Documents') =>
  application.sections.find(({ name }) => name === section)?.status

describe('PUT /applications/:id/sections/documents', () => {
  it('a private limited company is complete with its four documents; no licence is asked for', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveDocuments(COMPANY_DOCUMENTS)

    // Assert
    expect(saved.documents).toMatchObject(COMPANY_DOCUMENTS)
    expect(statusOf(saved)).toBe('complete')
  })

  it('keeps no regulatory licence for a company that isn’t a fintech', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveDocuments({ ...COMPANY_DOCUMENTS, regulatoryLicence: uploaded('licence.pdf') })

    // Assert
    expect(saved.documents.regulatoryLicence).toBeUndefined()
  })

  it('a fintech also needs its regulatory licence', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const lambda = await getApplication(LAMBDA)
    const { regulatoryLicence: _removed, ...withoutLicence } = lambda.documents

    // Act
    const saved = await saveDocuments(withoutLicence, LAMBDA)

    // Assert
    expect(statusOf(saved)).toBe('in_progress')
  })

  it('a removed document is gone, and with none left the section is Not started', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveDocuments(COMPANY_DOCUMENTS)

    // Act
    const oneRemoved = await saveDocuments({ ...COMPANY_DOCUMENTS, bankStatement: undefined })
    const allRemoved = await saveDocuments({})

    // Assert
    expect(oneRemoved.documents.bankStatement).toBeUndefined()
    expect(statusOf(oneRemoved)).toBe('in_progress')
    expect(statusOf(allRemoved)).toBe('not_started')
  })

  it('refuses a file that isn’t a JPG, PNG or PDF, or is over 10 MB, naming the document', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const wrongType = await failureOf(
      saveDocuments({ ...COMPANY_DOCUMENTS, ownershipChart: uploaded('ownership.docx') }),
    )
    const tooBig = await failureOf(
      saveDocuments({ ...COMPANY_DOCUMENTS, bankStatement: uploaded('statement.pdf', MAX_UPLOAD_BYTES + 1) }),
    )

    // Assert
    expect(wrongType?.status).toBe(422)
    expect(wrongType?.problem?.errors).toEqual({ ownershipChart: 'Upload a JPG, PNG or PDF' })
    expect(tooBig?.problem?.errors).toEqual({ bankStatement: 'Upload a file of 10 MB or less' })
  })

  it('becoming a fintech adds the licence to the checklist, so complete documents are In progress again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveDocuments(COMPANY_DOCUMENTS)
    const { entityType: fintech } = await getApplication(LAMBDA)

    // Act
    const saved = await apiClient.send(endpoints.saveEntityType, fintech, await seenSection(MU, 'Entity type'))

    // Assert
    expect(statusOf(saved)).toBe('in_progress')
  })

  it('reads the date on each new document from the file: two weeks before it was uploaded', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveDocuments(COMPANY_DOCUMENTS)

    // Assert
    expect(saved.documents.incorporation?.datedOn).toBe('2026-11-27')
    expect(saved.documents.proofOfAddress?.datedOn).toBe('2026-12-01')
  })

  it('a document already saved keeps its date, and a date sent with a new one isn’t kept', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const lambda = await getApplication(LAMBDA)
    const newStatement = { ...uploaded('bank-statement-dec-2026.pdf'), datedOn: '2020-01-01' }

    // Act
    const saved = await saveDocuments({ ...lambda.documents, bankStatement: newStatement }, LAMBDA)

    // Assert
    expect(saved.documents.proofOfAddress?.datedOn).toBe('2026-08-28')
    expect(saved.documents.bankStatement?.datedOn).toBe('2026-12-01')
  })

  it('a fintech that becomes a company keeps no licence', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    const { entityType: company } = await getApplication(MU)

    // Act
    const saved = await apiClient.send(endpoints.saveEntityType, company, await seenSection(LAMBDA, 'Entity type'))

    // Assert
    expect(saved.documents.regulatoryLicence).toBeUndefined()
    expect(statusOf(saved)).toBe('complete')
  })
})
