import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronsUpDown } from 'lucide-react'
import type { ReactElement } from 'react'
import { useConnection, type ConnectionStatus } from '@/web/api/connection'
import type { Entity } from '@/contract'
import { entitiesQuery, isApplication } from '@/web/api/entities'
import { CountBadge } from '@/web/components/badges'
import { Logo, LogoMark } from '@/web/components/logo'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/web/components/tooltip'
import { PopoverTrigger } from '@/web/components/popover'
import { plural } from '@/web/lib/format'
import type { ShellEntity } from '@/web/lib/static-shell'
import { cn } from '@/web/lib/utils'
import { EntitySwitcher } from './entity-switcher'
import { entityItems, FOOTER_ITEMS, GLOBAL_ITEMS, type NavItem, type Trail } from './nav-items'

const HEALTH_LINE: Record<ConnectionStatus, { label: string; dot: string }> = {
  unknown: { label: 'All systems normal', dot: 'bg-success' },
  ok: { label: 'All systems normal', dot: 'bg-success' },
  degraded: { label: 'Degraded', dot: 'bg-warning' },
  down: { label: 'Outage', dot: 'bg-danger' },
}

/** On the rail, labels are hidden, so each item gets a tooltip instead. */
function RailTip({ rail, label, children }: { rail: boolean; label: string; children: ReactElement }) {
  if (!rail) return children

  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="inline-end">{label}</TooltipContent>
    </Tooltip>
  )
}

function NavLink({ item, rail, trail }: { item: NavItem; rail: boolean; trail?: Trail }) {
  const Icon = item.icon
  const countClass = rail ? 'absolute inset-e-0.5 top-0.5 h-4 min-w-4 px-1 text-[10px]' : 'ms-auto'

  return (
    <RailTip rail={rail} label={item.label}>
      <Link
        {...item.link}
        activeOptions={{ exact: item.exact }}
        aria-current={item.trail && item.trail === trail ? 'page' : undefined}
        aria-label={rail ? item.label : undefined}
        className={cn('nav-item', rail ? 'nav-item-rail' : 'nav-item-tab')}
      >
        <Icon aria-hidden="true" strokeWidth={1.75} />
        {!rail && <span>{item.label}</span>}
        {item.count ? <CountBadge count={item.count} className={countClass} /> : null}
      </Link>
    </RailTip>
  )
}

function EntityTile({ name }: { name: string }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-tint text-body font-semibold text-primary-text">
      {name.charAt(0)}
    </span>
  )
}

function SwitcherCard({ name, caption }: { name: string; caption: string }) {
  const card = (
    <button
      type="button"
      aria-label={`Switch entity, current: ${name}, ${caption}`}
      className="flex w-full items-center gap-2.5 rounded-[10px] border border-line bg-surface px-2 py-1.75 text-start hover:bg-paper"
    >
      <EntityTile name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate text-table font-semibold">{name}</span>
        <span className="min-h-4 text-caption text-ink-muted">{caption}</span>
      </span>
      <ChevronsUpDown aria-hidden="true" className="size-4 text-ink-muted" />
    </button>
  )

  return (
    <EntitySwitcher side="bottom">
      <PopoverTrigger render={card} />
    </EntitySwitcher>
  )
}

function FullHeader({ name, caption }: { name: string; caption: string }) {
  return (
    <>
      <Link to="/" aria-label="Ledgerline home" className="flex h-8 items-center self-start rounded-md px-1.5">
        <Logo />
      </Link>
      <SwitcherCard name={name} caption={caption} />
    </>
  )
}

function RailHeader({ name }: { name: string }) {
  return (
    <>
      <Link to="/" aria-label="Ledgerline home" className="grid h-8 place-items-center rounded-md">
        <LogoMark />
      </Link>
      <EntitySwitcher side="inline-end">
        <RailTip rail label={name}>
          <PopoverTrigger
            render={
              <button type="button" aria-label={`Switch entity, current: ${name}`} className="mt-1 rounded-lg">
                <EntityTile name={name} />
              </button>
            }
          />
        </RailTip>
      </EntitySwitcher>
    </>
  )
}

function HealthLine({ rail }: { rail: boolean }) {
  const { status } = useConnection()
  const { label, dot } = HEALTH_LINE[status]

  return (
    <RailTip rail={rail} label={label}>
      <div
        role="status"
        aria-label={rail ? label : undefined}
        className={cn('flex h-7 items-center gap-2 px-2.5 text-caption text-ink-muted', rail && 'justify-center px-0')}
      >
        <span className={cn('size-2 shrink-0 rounded-full', dot)} />
        {!rail && <span>{label}</span>}
      </div>
    </RailTip>
  )
}

function CollapseButton({ rail, onToggle }: { rail: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'}
      aria-expanded={!rail}
      className="absolute top-5 -inset-e-3 z-30 grid size-6 place-items-center rounded-full border border-line bg-surface text-ink-muted shadow-card hover:text-ink"
    >
      <ChevronLeft aria-hidden="true" className={cn('size-3.5', rail && 'rotate-180')} />
    </button>
  )
}

type SidebarProps = {
  /** The entity whose banking screens are open; none at the global level. */
  entity?: ShellEntity
  rail: boolean
  /** Absent when the window is too narrow for the full sidebar. */
  onToggleRail?: () => void
  /** The page's trail, which marks its nav item active. */
  trail?: Trail
}

/** "14 entities", or "1 application" while none is live yet (first-time board). */
function entitiesCaption(entities: Entity[]) {
  const count = entities.length
  if (entities.every(isApplication)) return plural(count, 'application')

  return `${count} ${count === 1 ? 'entity' : 'entities'}`
}

export function Sidebar({ entity, rail, onToggleRail, trail }: SidebarProps) {
  const name = entity?.name ?? 'All entities'
  const { data: entities } = useQuery(entitiesQuery())
  // Blank until the list loads; the caption line keeps its height either way.
  const caption = entity?.role ?? (entities ? entitiesCaption(entities) : '')
  const items = entity ? entityItems(entity) : GLOBAL_ITEMS

  return (
    <nav aria-label="Main" className={cn('sidebar', rail ? 'w-18 items-center' : 'w-60')}>
      {onToggleRail && <CollapseButton rail={rail} onToggle={onToggleRail} />}
      {rail ? <RailHeader name={name} /> : <FullHeader name={name} caption={caption} />}

      <div className={cn('flex flex-col gap-0.5', rail && 'w-full')}>
        {items.map((item) => (
          <NavLink key={item.label} item={item} rail={rail} trail={trail} />
        ))}
      </div>

      <div className="flex-1" />
      <hr className={cn('border-line', rail ? 'w-10' : 'w-full')} />
      <div className={cn('flex flex-col gap-0.5', rail && 'w-full')}>
        <HealthLine rail={rail} />
        {FOOTER_ITEMS.map((item) => (
          <NavLink key={item.label} item={item} rail={rail} />
        ))}
      </div>
    </nav>
  )
}
