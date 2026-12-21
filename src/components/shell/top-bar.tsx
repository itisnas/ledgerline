import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, type LinkOptions } from '@tanstack/react-router'
import { Bell, ChevronRight, Moon, Settings, Shield, Sun } from 'lucide-react'
import { Fragment } from 'react'
import { CountBadge } from '@/components/badges'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { setThemePreference, useResolvedTheme } from '@/lib/preferences'
import { meQuery } from '@/api/session'
import { BELL_COUNT, type ShellEntity } from '@/lib/static-shell'

export type Crumb = { label: string; link?: LinkOptions }

function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-table text-ink-muted">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1
        return (
          <Fragment key={c.label}>
            {i > 0 && <ChevronRight aria-hidden="true" className="size-3.5 opacity-60 rtl:-scale-x-100" />}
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

function IconTip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

function ThemeToggle() {
  const theme = useResolvedTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`
  return (
    <IconTip label={label}>
      <Button variant="ghost" size="icon" aria-label={label} onClick={() => setThemePreference(next)}>
        {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
      </Button>
    </IconTip>
  )
}

function AvatarMenu({ entity }: { entity?: ShellEntity }) {
  // In cache from the root loader, so this never suspends.
  const { data: me } = useSuspenseQuery(meQuery())
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="grid size-8 place-items-center rounded-full bg-primary-fill text-table font-semibold text-on-primary ring-1 ring-line"
      >
        {me.name.charAt(0)}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-70 p-1.5">
        <div className="flex items-center gap-2.5 px-2.5 pt-2 pb-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-fill text-table font-semibold text-on-primary ring-1 ring-line">
            {me.name.charAt(0)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-table font-semibold">{me.name}</span>
            <span className="truncate text-caption text-ink-muted">{me.email}</span>
          </span>
        </div>
        {entity && (
          <div className="px-2.5 pb-2.5">
            <span className="inline-flex h-[22px] items-center gap-[5px] rounded-full bg-neutral-bg px-2 text-caption font-medium text-neutral">
              <Shield aria-hidden="true" className="size-3" />
              {entity.role} in {entity.name}
            </span>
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

export function TopBar({ crumbs, entity }: { crumbs: Crumb[]; entity?: ShellEntity }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-6">
      <Breadcrumb crumbs={crumbs} />
      <div className="flex items-center gap-2">
        {/* ponytail: the bell popover arrives in slice 6.4, Demo controls in 0.6. */}
        <IconTip label="Notifications">
          <Button variant="ghost" size="icon" aria-label={`Notifications, ${BELL_COUNT} new`} className="relative">
            <Bell className="size-[18px]" />
            <CountBadge
              count={BELL_COUNT}
              className="pointer-events-none absolute end-0 top-0 h-[13px] min-w-[13px] px-[3px] text-[9px] ring-2 ring-surface"
            />
          </Button>
        </IconTip>
        <ThemeToggle />
        <button
          type="button"
          className="inline-flex h-8 items-center rounded-full border border-dashed border-control px-3 text-[12.5px] font-medium text-ink-muted hover:text-ink"
        >
          Demo
        </button>
        <AvatarMenu entity={entity} />
      </div>
    </header>
  )
}
