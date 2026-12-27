import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Ellipsis, Eye } from 'lucide-react'
import type { Me, QueueItem, Reviewer, StaffTitle } from '@/contract'
import { isLead, isUnclaimed } from '@/domain/compliance/assignment'
import { reviewsOf } from '@/domain/compliance/queue'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { queueQuery, reviewersQuery, useAssign, useClaim } from '../api'
import { ReviewerAvatar } from '../reviewer-avatar'

/** A title as the Assign to… menu shortens it (canvas CmpQueue, Unassigned). */
const ROLE: Record<StaffTitle, string> = { 'Compliance lead': 'Lead', 'Compliance analyst': 'Analyst' }

interface ReviewerChoiceProps {
  reviewer: Reviewer
  me: Me
  openCases: number
}

function ReviewerChoice({ reviewer, me, openCases }: ReviewerChoiceProps) {
  const name = reviewer.name === me.name ? `${reviewer.name} (you)` : reviewer.name

  return (
    <>
      <ReviewerAvatar reviewer={reviewer.name} you={me.name} />
      <span className="flex flex-col">
        <span>{name}</span>
        {/* Keeps the two lines apart in the item's accessible name. */}{' '}
        {/* Muted even on the highlighted row, which recolours what's inside it. */}
        <span className="text-caption text-ink-muted!">{`${ROLE[reviewer.title]} · ${openCases} open`}</span>
      </span>
    </>
  )
}

/** Leads only: each reviewer, with how many open cases they hold. */
function AssignTo({ item, me }: { item: QueueItem; me: Me }) {
  const { data: reviewers = [] } = useQuery(reviewersQuery())
  const { data: queue = [] } = useQuery(queueQuery())
  const assign = useAssign(item)

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel>Assign to… · leads only</DropdownMenuLabel>
        {reviewers.map((reviewer) => (
          <DropdownMenuItem key={reviewer.name} onClick={() => assign.mutate(reviewer.name)}>
            <ReviewerChoice reviewer={reviewer} me={me} openCases={reviewsOf(queue, reviewer.name).length} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuGroup>
    </>
  )
}

function CaseMenu({ item, me }: { item: QueueItem; me: Me }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={`More actions for ${item.entityName}`} />}
      >
        <Ellipsis aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-62" aria-label={`Actions for ${item.entityName}`}>
        <DropdownMenuItem render={<Link to="/compliance/applications/$appId" params={{ appId: item.id }} />}>
          <Eye aria-hidden="true" className="size-4 text-ink-muted" />
          Open without claiming
        </DropdownMenuItem>
        {isLead(me.title) && <AssignTo item={item} me={me} />}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Unclaimed({ item, me }: { item: QueueItem; me: Me }) {
  const claim = useClaim(item)

  return (
    <span className="flex justify-end gap-1">
      <Button variant="secondary" size="sm" disabled={claim.isPending} onClick={() => claim.mutate()}>
        Claim
      </Button>
      <CaseMenu item={item} me={me} />
    </span>
  )
}

/** An unclaimed case is claimed or assigned from its row; any other is opened (canvas CmpQueue). */
export function CaseActions({ item, me }: { item: QueueItem; me: Me }) {
  if (isUnclaimed(item)) return <Unclaimed item={item} me={me} />

  return (
    <span className="flex justify-end">
      <Link
        to="/compliance/applications/$appId"
        params={{ appId: item.id }}
        aria-label={`Open ${item.entityName}`}
        className={buttonVariants({ variant: 'tertiary', size: 'sm' })}
      >
        Open
      </Link>
    </span>
  )
}
