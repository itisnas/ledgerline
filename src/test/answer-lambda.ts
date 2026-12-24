import { endpoints, PersonDetails } from '@/contract'
import { apiClient } from '@/web/api/client'
import { LAMBDA } from '@/server/seeds/entity-ids'

const lambda = () => apiClient.get(endpoints.application, undefined, { id: LAMBDA })

/** Lambda Pay's Documents request answered through the API: a newer proof of address. Needs Andrew signed in. */
export async function answerLambdasDocumentsRequest() {
  const { documents } = await lambda()
  const proofOfAddress = { name: 'new-utility-bill.pdf', size: 300_000, uploadedAt: '2026-12-15T10:00:00Z' }

  await apiClient.send(endpoints.saveDocuments, { ...documents, proofOfAddress }, { params: { id: LAMBDA } })
}

/** Both of Lambda Pay's requests answered: the proof of address, then Daniel Osei's details saved again. */
export async function answerLambdasRequests() {
  await answerLambdasDocumentsRequest()

  const daniel = (await lambda()).people.find((person) => person.firstName === 'Daniel')
  if (!daniel) throw new Error('Lambda Pay has no Daniel Osei')

  await apiClient.send(endpoints.updatePerson, PersonDetails.parse(daniel), {
    params: { id: LAMBDA, personId: daniel.id },
  })
}
