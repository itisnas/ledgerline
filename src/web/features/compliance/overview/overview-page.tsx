import { MyReviews } from './my-reviews'
import { OverviewHeader } from './overview-header'
import { Resubmitted } from './resubmitted'
import { StatCards } from './stat-cards'

/** The compliance console's home (canvas CmpOverview): the queue at a glance, then the cases on your desk. */
export function OverviewPage() {
  return (
    <>
      <OverviewHeader />
      <StatCards />
      <MyReviews />
      <Resubmitted />
    </>
  )
}
