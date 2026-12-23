import { endpoints } from '@/contract'
import { bySubmission, isSubmitted, queueItem } from '@/domain/compliance-queue'
import { latency, route } from '../http'
import { staffOnly } from '../guards'
import { allApplications, published } from '../store/applications'
import { reviewOf } from '../store/reviews'

export const complianceHandlers = [
  // The overview's and the queue's critical data.
  route(endpoints.complianceQueue, async () => {
    await latency('critical')

    const refused = staffOnly()
    if (refused) return refused

    return allApplications()
      .map(published)
      .filter(isSubmitted)
      .map((application) => queueItem(application, reviewOf(application.id)))
      .sort(bySubmission)
  }),
]
