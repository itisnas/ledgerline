import { endpoints, SectionName, type Application, type FieldCheck } from '@/contract'
import { reviewFields } from '@/domain/compliance/review'
import { apiClient } from '@/web/api/client'

export const everyFieldVerified = (application: Application): FieldCheck[] =>
  SectionName.options.flatMap((section) =>
    reviewFields(application, section).map((field) => ({ section, field, verdict: 'Verified' })),
  )

/**
 * The case ready to approve, through the API: every field verified and every screening hit a false positive. Needs
 * its reviewer signed in.
 */
export async function finishReview(id: string) {
  const { application, screening } = await apiClient.get(endpoints.complianceCase, undefined, { id })

  await apiClient.send(endpoints.checkFields, { checks: everyFieldVerified(application) }, { params: { id } })

  for (const hit of screening?.hits ?? []) {
    const note = 'Different date of birth and nationality. Not our applicant.'
    await apiClient.send(endpoints.resolveHit, { verdict: 'False positive', note }, { params: { id: hit.id } })
  }
}
