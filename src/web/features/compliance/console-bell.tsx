import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { RotateCw, User, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { QueueItem } from '@/contract'
import { resubmitted } from '@/domain/compliance/queue'
import { SLA_CHECK_TIME, yourAssignments, type AssignmentNotice } from '@/domain/compliance/assignment-notices'
import { meQuery } from '@/web/api/session'
import { Button } from '@/web/components/button'
import { NotificationBell } from '@/web/components/notification-bell'
import { formatDayMonth, formatDayTime } from '@/web/lib/format'
import { useToggle } from '@/web/lib/use-toggle'
import { cn } from '@/web/lib/utils'
import { queueQuery } from './api'
import { fieldsChanged } from './changes-copy'

interface NoticeProps {
  item: QueueItem
  icon: LucideIcon
  iconClass: string
  title: string
  detail: string
  when: string
}

/** One notification, linking to its case: icon, what happened, the detail, then when. */
function Notice({ item, icon: Icon, iconClass, title, detail, when }: NoticeProps) {
  return (
    <li>
      <Link to="/compliance/applications/$appId" params={{ appId: item.id }} className="notification-row">
        <Icon aria-hidden="true" className={cn('size-4 shrink-0', iconClass)} />
        <span className="flex flex-1 flex-col">
          <span className="text-table font-medium">{title}</span>
          <span className="text-caption text-ink-muted">{detail}</span>
        </span>
        <span className="text-caption text-ink-muted">{when}</span>
      </Link>
    </li>
  )
}

function Resubmission({ item }: { item: QueueItem }) {
  if (!item.resubmittedAt) throw new Error(`${item.id} is listed as resubmitted without a date`)

  return (
    <Notice
      item={item}
      icon={RotateCw}
      iconClass="text-info"
      title={`${item.entityName} resubmitted`}
      detail={`${fieldsChanged(item.changedFields)} · ${item.reviewer?.name ?? 'Unassigned'}`}
      when={formatDayTime(item.resubmittedAt)}
    />
  )
}

type NoticeWords = { title: string; detail: string; when: string }

function noticeWords(notice: AssignmentNotice): NoticeWords {
  const name = notice.item.entityName
  if (notice.kind === 'over SLA')
    return {
      title: `${name} is over SLA`,
      detail: `${notice.days} working days in review`,
      when: `${formatDayMonth(notice.day)} ${SLA_CHECK_TIME}`,
    }

  return { title: `${name} assigned to you`, detail: `By ${notice.by.name}`, when: formatDayTime(notice.at) }
}

function Assignment({ notice }: { notice: AssignmentNotice }) {
  return <Notice item={notice.item} icon={User} iconClass="text-ink-muted" {...noticeWords(notice)} />
}

interface GroupProps {
  name: string
  count: number
  children: ReactNode
}

/** "Resubmitted · 1", then its notifications. */
function Group({ name, count, children }: GroupProps) {
  return (
    <>
      <span className="block px-4 pt-2.5 pb-1 menu-label">{`${name} · ${count}`}</span>
      {count ? (
        <ul aria-label={name} className="pb-1.5">
          {children}
        </ul>
      ) : (
        <p className="px-4 pt-1 pb-3 text-table text-ink-muted">Nothing new.</p>
      )}
    </>
  )
}

/**
 * The console's bell: cases clients have resubmitted, then the reviewer's own cases over the SLA or given to them
 * (canvas CmpBell).
 */
export function ConsoleBell() {
  const { data: items = [] } = useQuery(queueQuery())
  const { data: me } = useQuery(meQuery())
  const [allRead, markAllRead] = useToggle()

  const resubmissions = resubmitted(items)
  const assignments = me ? yourAssignments(items, me.id) : []

  // ponytail: read state lasts the visit; keep it per reviewer on the server if it should survive a reload.
  return (
    <NotificationBell count={allRead ? 0 : resubmissions.length + assignments.length}>
      <div className="flex items-center border-b border-line px-4 py-3">
        <span className="text-card-title font-semibold">Notifications</span>
        <Button variant="tertiary" size="sm" className="ms-auto" onClick={markAllRead.on}>
          Mark all as read
        </Button>
      </div>
      <Group name="Resubmitted" count={resubmissions.length}>
        {resubmissions.map((item) => (
          <Resubmission key={item.id} item={item} />
        ))}
      </Group>
      <Group name="Assigned to you" count={assignments.length}>
        {assignments.map((notice) => (
          <Assignment key={notice.item.id} notice={notice} />
        ))}
      </Group>
    </NotificationBell>
  )
}
