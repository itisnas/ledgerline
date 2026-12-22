import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Bell, ChevronRight, Settings } from 'lucide-react'
import { Fragment } from 'react'
import { CountBadge, RoleBadge } from '@/web/components/badges'
import { DemoControls } from '@/web/components/demo-controls'
import { IconTip } from '@/web/components/icon-tip'
import { ThemeSwitch } from '@/web/components/theme-switch'
import { ThemeToggle } from '@/web/components/theme-toggle'
import { Button } from '@/web/components/button'
import { Skeleton } from '@/web/components/panel'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { meQuery } from '@/web/api/session'
import { BELL_COUNT, type ShellEntity } from '@/web/lib/static-shell'
import type { Crumb } from '@/web/lib/route-meta'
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

function AvatarMenu({ entity }: { entity?: ShellEntity }) {
  // In cache from the root loader, so this never suspends.
  const { data: me } = useSuspenseQuery(meQuery())

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="rounded-full">
        <Avatar name={me.name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-70 p-1.5">
        <div className="flex items-center gap-2.5 px-2.5 pt-2 pb-2.5">
          <Avatar name={me.name} />
          <span className="flex min-w-0 flex-col">
            <span className="text-table font-semibold">{me.name}</span>
            <span className="truncate text-caption text-ink-muted">{me.email}</span>
          </span>
        </div>
        {entity && (
          <div className="px-2.5 pb-2.5">
            <RoleBadge role={entity.role} label={`${entity.role} in ${entity.name}`} />
          </div>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/settings" />}>
          <Settings aria-hidden="true" className="text-ink-muted" />
          Settings
        </DropdownMenuItem>
        <div className="px-2.5 pt-1.5 pb-2">
          <span className="mb-1.5 block text-[11.5px] font-medium text-ink-muted">Theme</span>
          <ThemeSwitch className="w-full" />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type TopBarProps = {
  crumbs: Crumb[]
  entity?: ShellEntity
  /** In the loading shell: Demo and the avatar only show, with the signed-in name once it's known. */
  still?: { name?: string }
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
      <span aria-hidden="true" className="demo-pill demo-trigger">Demo</span>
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

export function TopBar({ crumbs, entity, still }: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-6">
      <Breadcrumb crumbs={crumbs} />
      <div className="flex items-center gap-2">
        {/* ponytail: the bell popover arrives in slice 6.4. */}
        <IconTip label="Notifications">
          <Button variant="ghost" size="icon" aria-label={`Notifications, ${BELL_COUNT} new`} className="relative">
            <Bell className="size-4.5" />
            <CountBadge
              count={BELL_COUNT}
              className="pointer-events-none absolute inset-e-0 top-0 h-3.25 min-w-3.25 px-0.75 text-[9px] ring-2 ring-surface"
            />
          </Button>
        </IconTip>
        <ThemeToggle />
        {still ? <StillPlaces name={still.name} /> : <SessionControls entity={entity} />}
      </div>
      <StatusBanner />
    </header>
  )
}
