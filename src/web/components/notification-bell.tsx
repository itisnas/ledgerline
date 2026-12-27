import { Bell } from 'lucide-react'
import type { ReactNode } from 'react'
import { CountBadge } from './badges'
import { Button } from './button'
import { IconTip } from './icon-tip'
import { Popover, PopoverContent, PopoverTrigger } from './popover'

function BellFace({ count }: { count: number }) {
  return (
    <>
      <Bell className="size-4.5" />
      {count > 0 && (
        <CountBadge
          count={count}
          className="pointer-events-none absolute inset-e-0 top-0 h-3.25 min-w-3.25 px-0.75 text-[9px] ring-2 ring-surface"
        />
      )}
    </>
  )
}

interface NotificationBellProps {
  count: number
  children?: ReactNode
}

/** The top bar's bell with its count of what's new; given `children`, it opens them (canvas CmpBell). */
export function NotificationBell({ count, children }: NotificationBellProps) {
  const label = count > 0 ? `Notifications, ${count} new` : 'Notifications'

  if (!children)
    return (
      <IconTip label="Notifications">
        <Button variant="ghost" size="icon" aria-label={label} className="relative">
          <BellFace count={count} />
        </Button>
      </IconTip>
    )

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon" aria-label={label} className="relative" />}>
        <BellFace count={count} />
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="Notifications" className="w-95 p-0">
        {children}
      </PopoverContent>
    </Popover>
  )
}
