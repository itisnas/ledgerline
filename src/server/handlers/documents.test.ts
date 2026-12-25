import { setupServer } from 'msw/node'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ApiError, apiClient } from '@/web/api/client'
import {
  DEMO_EMAIL,
  endpoints,
  MAX_UPLOAD_BYTES,
  type Application,
  type DocumentsAnswers,
  type UploadedDocument,
} from '@/contract'
import { signInAs } from '@/test/session'
import { reset } from '../store/db'
import { handlers } from './index'
import { KAPPA, LAMBDA, MU } from '@/server/seeds/entity-ids'

const server = setupServer(...handlers)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())
beforeEach(() => reset())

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

const saveDocuments = (answers: DocumentsAnswers, id = MU) =>
  apiClient.send(endpoints.saveDocuments, answers, { params: { id } })
const getApplication = (id = MU) => apiClient.get(endpoints.application, undefined, { id })
const failureOf = (call: Promise<unknown>) =>
  call.then(
    () => undefined,
    (e: ApiError) => e,
  )

const statusOf = (application: Application, section = 'Documents') =>
  application.sections.find(({ name }) => name === section)?.status

describe('PUT /applications/:id/sections/documents', () => {
  it('needs a signed-in user', async () => {
    // Act
    const error = await failureOf(saveDocuments(COMPANY_DOCUMENTS))

    // Assert
    expect(error?.status).toBe(401)
  })

  it('a private limited company is complete with its four documents; no licence is asked for', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const saved = await saveDocuments(COMPANY_DOCUMENTS)

    // Assert
    expect(saved.documents).toMatchObject(COMPANY_DOCUMENTS)
    expect(statusOf(saved)).toBe('Complete')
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
    expect(statusOf(saved)).toBe('In progress')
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
    expect(statusOf(oneRemoved)).toBe('In progress')
    expect(statusOf(allRemoved)).toBe('Not started')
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

  it('can’t change an application that is with compliance', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const error = await failureOf(saveDocuments(COMPANY_DOCUMENTS, KAPPA))

    // Assert
    expect(error?.status).toBe(409)
  })

  it('becoming a fintech adds the licence to the checklist, so complete documents are In progress again', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)
    await saveDocuments(COMPANY_DOCUMENTS)
    const { entityType: fintech } = await getApplication(LAMBDA)

    // Act
    const saved = await apiClient.send(endpoints.saveEntityType, fintech, { params: { id: MU } })

    // Assert
    expect(statusOf(saved)).toBe('In progress')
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
    const saved = await apiClient.send(endpoints.saveEntityType, company, { params: { id: LAMBDA } })

    // Assert
    expect(saved.documents.regulatoryLicence).toBeUndefined()
    expect(statusOf(saved)).toBe('Complete')
  })
})

describe('Seeded documents', () => {
  it('Mu Trading has none yet, as on the overview board', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const mu = await getApplication()

    // Assert
    expect(mu.documents).toEqual({})
    expect(statusOf(mu)).toBe('Not started')
  })

  it('Lambda Pay, a fintech, has all five, including its licence', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const lambda = await getApplication(LAMBDA)

    // Assert
    expect(Object.keys(lambda.documents).sort()).toEqual([
      'bankStatement',
      'incorporation',
      'ownershipChart',
      'proofOfAddress',
      'regulatoryLicence',
    ])
  })

  it('Kappa’s proof of address is dated 02/09/26, too old to accept, as on the canvas (CmpDocs)', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.andrew)

    // Act
    const kappa = await getApplication(KAPPA)

    // Assert
    expect(kappa.documents.proofOfAddress?.datedOn).toBe('2026-09-02')
  })
})
