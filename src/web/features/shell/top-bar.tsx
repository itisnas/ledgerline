import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftRight, ChevronRight, Lock, LogOut, PanelLeft, Settings } from 'lucide-react'
import { Fragment } from 'react'
import { RoleBadge } from '@/web/components/badges'
import { useSignOut } from '@/web/features/auth'
import { ConsoleBell } from '@/web/features/compliance'
import { DemoControls, useSwitchSides } from '@/web/features/demo'
import { THEME_OPTIONS, useThemePreference } from '@/web/lib/preferences'
import { ThemeToggle } from '@/web/components/theme-toggle'
import { Button } from '@/web/components/button'
import { NotificationBell } from '@/web/components/notification-bell'
import { Skeleton } from '@/web/components/panel'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuSegment,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import type { Me } from '@/contract'
import { meQuery } from '@/web/api/session'
import type { ShellEntity } from './static-shell'
import { useApprovals } from './approvals'
import type { Crumb } from './route-meta'
import { StatusBanner } from './status-banner'

function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-table text-ink-muted">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1

        return (
          <Fragment key={c.label}>
            {i > 0 && <ChevronRight aria-hidden="true" className="size-3.5 opacity-60" />}
            {last ? (
              <span aria-current="page" className="truncate font-medium text-ink">
                {c.label}
              </span>
            ) : (
              <Link {...c.link} className="truncate rounded-sm hover:text-ink">
                {c.label}
              </Link>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-fill text-table font-semibold text-on-primary ring-1 ring-line">
      {name.charAt(0)}
    </span>
  )
}

/** The presenter's jump to the other side of the demo, set apart from the product's own items. */
function SwitchSidesItem() {
  const sides = useSwitchSides()
  if (!sides) return null

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuLabel className="flex items-center gap-1.5">
          Demo <span className="demo-pill h-4.5 px-1.5 text-[10.5px]">internal</span>
        </DropdownMenuLabel>
        <DropdownMenuItem onClick={() => void sides.switchSides()}>
          <ArrowLeftRight aria-hidden="true" className="text-ink-muted" />
          {sides.label}
        </DropdownMenuItem>
      </DropdownMenuGroup>
    </>
  )
}

/** Light · Dark · System as the menu's own choices, so its arrow keys reach them. */
function ThemeChoice() {
  const { pref, choose } = useThemePreference()

  return (
    <DropdownMenuRadioGroup value={pref} onValueChange={choose} className="px-2.5 pb-2">
      <DropdownMenuLabel className="px-0 pt-1.5 pb-1.5">Theme</DropdownMenuLabel>
      <div className="seg-track flex">
        {THEME_OPTIONS.map((o) => (
          <DropdownMenuSegment key={o.value} value={o.value} closeOnClick={false}>
            {o.label}
          </DropdownMenuSegment>
        ))}
      </div>
    </DropdownMenuRadioGroup>
  )
}

/** "Nadia Karim · Compliance lead" for staff; clients have no title, so just their name. */
function nameAndTitle(me: Me) {
  return me.title ? `${me.name} · ${me.title}` : me.name
}

function AvatarMenu({ entity }: { entity?: ShellEntity }) {
  // In cache from the root loader, so this never suspends.
  const { data: me } = useSuspenseQuery(meQuery())
  const signOut = useSignOut()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`${me.name}, account menu`} className="rounded-full">
        <Avatar name={me.name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={`Account, ${nameAndTitle(me)}`} className="w-70 p-1.5">
        {/* Who is signed in: a named group, since a menu may hold only items, groups and separators. */}
        <DropdownMenuGroup aria-label="Signed in as">
          <div className="flex items-center gap-2.5 px-2.5 pt-2 pb-2.5">
            <Avatar name={me.name} />
            <span className="flex min-w-0 flex-col">
              <span className="text-table font-semibold">{nameAndTitle(me)}</span>
              <span className="truncate text-caption text-ink-muted">{me.email}</span>
            </span>
          </div>
          {entity && (
            <div className="px-2.5 pb-2.5">
              <RoleBadge role={entity.role} label={`${entity.role} in ${entity.name}`} />
            </div>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {/* Settings is the client app's page; the console has none of its own yet. */}
        {me.kind === 'client' && (
          <DropdownMenuItem render={<Link to="/settings" />}>
            <Settings aria-hidden="true" className="text-ink-muted" />
            Settings
          </DropdownMenuItem>
        )}
        <ThemeChoice />
        <DropdownMenuItem onClick={signOut}>
          <LogOut aria-hidden="true" className="text-ink-muted" />
          Sign out
        </DropdownMenuItem>
        <SwitchSidesItem />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The top bar's sidebar toggle: whether the sidebar shows in full (or its sheet is open), and what flips it. */
type SidebarToggle = { expanded: boolean; toggle: () => void }

type TopBarProps = {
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
        <span aria-hidden="true">
          <Avatar name={name} />
        </span>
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

/**
 * The console's bell lists resubmissions once the session is in. Until its popover arrives (slice 6.4), the client's
 * counts what waits for their approval, as the banner and the Approvals badge do: in the open entity, or across them all.
 */
function TopBarBell({ inConsole, still, entityId }: { inConsole: boolean; still: boolean; entityId?: string }) {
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
