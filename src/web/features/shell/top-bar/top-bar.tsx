import { Lock, PanelLeft } from 'lucide-react'
import { Avatar } from '@/web/components/avatar'
import { Button } from '@/web/components/button'
import { NotificationBell } from '@/web/components/notification-bell'
import { Skeleton } from '@/web/components/skeleton'
import { ThemeToggle } from '@/web/components/theme-toggle'
import { ConsoleBell } from '@/web/features/compliance'
import { DemoControls } from '@/web/features/demo'
import { useApprovals } from '../approvals'
import type { Crumb } from '../route-meta'
import type { ShellEntity } from '../static-shell'
import { AvatarMenu } from './account-menu'
import { Breadcrumb } from './breadcrumb'
import { StatusBanner } from './status-banner'

/** The top bar's sidebar toggle: whether the sidebar shows in full (or its sheet is open), and what flips it. */
type SidebarToggle = { expanded: boolean; toggle: () => void }

interface TopBarProps {
  crumbs: Crumb[]
  /** The Compliance console's top bar: it says it is internal, and its bell counts new cases. */
  inConsole?: boolean
  entity?: ShellEntity
  /** In the loading shell: Demo and the avatar only show, with the signed-in name once it's known. */
  still?: { name?: string }
  sidebar: SidebarToggle
}

/** Demo controls and the account menu: both act on the entity and the session. */
function SessionControls({ entity }: { entity?: ShellEntity }) {
  return (
    <>
      <DemoControls entity={entity} />
      <AvatarMenu entity={entity} />
    </>
  )
}

/**
 * Their look in the loading shell, the same size, so nothing moves: the avatar's initial once the session is known,
 * a skeleton before. Nothing opens, since that shell and anything open in it are about to be replaced.
 */
function StillPlaces({ name }: { name?: string }) {
  return (
    <>
      <span aria-hidden="true" className="demo-pill demo-trigger">
        Demo
      </span>
      {name ? (
        <Avatar initials={name.charAt(0)} tone="primary" size="default" />
      ) : (
        <Skeleton className="size-8 shrink-0 rounded-full" />
      )}
    </>
  )
}

/** Before the console's breadcrumb, so nobody mistakes it for the client app (spec: Compliance console, Look). */
function InternalPill() {
  return (
    <span className="internal-pill">
      <Lock aria-hidden="true" className="size-3.5" />
      Internal · Ledgerline staff only
    </span>
  )
}

/** The panel icon, then a hairline before the breadcrumb (canvas Top bar, inset). */
function SidebarButton({ expanded, toggle }: SidebarToggle) {
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
        aria-expanded={expanded}
        onClick={toggle}
      >
        <PanelLeft className="size-4.5" />
      </Button>
      <span aria-hidden="true" className="h-4 w-px shrink-0 bg-line" />
    </>
  )
}

interface TopBarBellProps {
  inConsole: boolean
  still: boolean
  entityId?: string
}

/**
 * The console's bell lists resubmissions once the session is in. Until its popover arrives (slice 6.4), the client's
 * counts what waits for their approval, as the banner and the Approvals badge do: in the open entity, or across them all.
 */
function TopBarBell({ inConsole, still, entityId }: TopBarBellProps) {
  const approvals = useApprovals(entityId)

  if (!inConsole) return <NotificationBell count={approvals ?? 0} />
  if (still) return <NotificationBell count={0} />

  return <ConsoleBell />
}

export function TopBar({ crumbs, inConsole = false, entity, still, sidebar }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-paper px-6">
      <div className="flex min-w-0 items-center gap-3">
        <SidebarButton expanded={sidebar.expanded} toggle={sidebar.toggle} />
        {inConsole && <InternalPill />}
        <Breadcrumb crumbs={crumbs} />
      </div>
      <div className="flex items-center gap-2">
        <TopBarBell inConsole={inConsole} still={still !== undefined} entityId={entity?.id} />
        <ThemeToggle />
        {still ? <StillPlaces name={still.name} /> : <SessionControls entity={entity} />}
      </div>
      <StatusBanner />
    </header>
  )
}
