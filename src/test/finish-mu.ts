import { vi } from 'vitest'
import { DEMO_EMAIL, endpoints, ID_CHECK_SECONDS } from '@/contract'
import { ALL_DECLARED } from '@/domain/onboarding/declarations'
import { apiClient } from '@/web/api/client'
import { MU } from '@/server/seeds/entity-ids'
import { AMARA, BEN } from '@/server/seeds/person-ids'
import { signInAs } from './session'

/**
 * Mu Trading's first six sections finished the way Andrew finishes them in Journey 1, through the API.
 * Needs Andrew signed in, and Date faked (vi.useFakeTimers({ toFake: ['Date'] })): the ID checks finish when the clock
 * passes them.
 */
export async function finishMuSections() {
  const params = { params: { id: MU } }
  const uploadedAt = '2026-12-15T10:00:00Z'

  await apiClient.send(
    endpoints.saveCompanyDetails,
    {
      country: 'United Kingdom',
      source: 'Companies House',
      companyNumber: '14829377',
      tradingName: 'Mu Trading',
      phoneCode: '+44',
      phoneNumber: '113 496 0712',
    },
    params,
  )

  await apiClient.send(
    endpoints.saveDocuments,
    {
      incorporation: { name: 'certificate.pdf', size: 400_000, uploadedAt },
      proofOfAddress: { name: 'utility-bill.pdf', size: 400_000, uploadedAt },
      ownershipChart: { name: 'ownership-chart.png', size: 200_000, uploadedAt },
      bankStatement: { name: 'bank-statement.pdf', size: 400_000, uploadedAt },
    },
    params,
  )

  await apiClient.send(
    endpoints.saveIdentity,
    {
      document: 'Driving licence',
      front: { name: 'licence-front.jpg', size: 1_000_000 },
      back: { name: 'licence-back.jpg', size: 1_000_000 },
      selfieAt: uploadedAt,
    },
    params,
  )
  await apiClient.send(endpoints.submitIdentity, undefined, params)

  for (const personId of [AMARA, BEN]) {
    await apiClient.send(endpoints.sendIdCheck, undefined, { params: { id: MU, personId } })
  }

  vi.setSystemTime(new Date(Date.now() + ID_CHECK_SECONDS * 1000))
}

/** Mu Trading submitted, as at the end of Journey 1: every section finished and the declarations ticked. */
export async function submitMu() {
  await finishMuSections()
  await apiClient.send(endpoints.saveDeclarations, ALL_DECLARED, { params: { id: MU } })
  await apiClient.send(endpoints.submitApplication, undefined, { params: { id: MU } })
}

/** Andrew signs in and sends Mu Trading to compliance, as in Journey 1. */
export async function submitMuAsAndrew() {
  vi.useFakeTimers({ toFake: ['Date'] })
  await signInAs(DEMO_EMAIL.andrew)
  await submitMu()
}
