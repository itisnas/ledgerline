import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronsUpDown } from 'lucide-react'
import type { ReactElement } from 'react'
import { useConnection, type ConnectionStatus } from './connection-status'
import { CountBadge } from '@/web/components/badges'
import { Logo, LogoMark } from '@/web/components/logo'
import { Skeleton } from '@/web/components/panel'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/web/components/tooltip'
import { PopoverTrigger } from '@/web/components/popover'
import { HOME } from '@/web/api/session'
import { cn } from '@/web/lib/utils'
import { EntitySwitcher } from './entity-switcher'
import { CONSOLE_ITEMS, entityItems, FOOTER_ITEMS, GLOBAL_ITEMS, type NavItem, type Trail } from './nav-items'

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

export type Card = { name: string; caption: string }

/** What the card shows: the entity's tile, name and caption. */
function CardFace({ name, caption }: Card) {
  return (
    <>
      <EntityTile name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate text-table font-semibold">{name}</span>
        <span className="min-h-4 text-caption text-ink-muted">{caption}</span>
      </span>
      <ChevronsUpDown aria-hidden="true" className="size-4 text-ink-muted" />
    </>
  )
}

function SwitcherCard({ name, caption }: Card) {
  const card = (
    <button type="button" aria-label={`Switch entity, current: ${name}, ${caption}`} className="entity-card text-start hover:bg-paper">
      <CardFace name={name} caption={caption} />
    </button>
  )

  return (
    <EntitySwitcher side="bottom">
      <PopoverTrigger render={card} />
    </EntitySwitcher>
  )
}

function LogoLink({ rail, inConsole }: { rail: boolean; inConsole: boolean }) {
  const home = HOME[inConsole ? 'compliance' : 'client']

  if (rail) {
    return (
      <Link to={home} aria-label="Ledgerline home" className="grid h-8 place-items-center rounded-md">
        <LogoMark />
      </Link>
    )
  }

  return (
    <div className="flex h-8 items-center gap-1">
      <Link to={home} aria-label="Ledgerline home" className="flex h-8 items-center rounded-md px-1.5">
        <Logo />
      </Link>
      {/* The canvas's tag has a lock too; beside our serif wordmark it runs under the collapse button, so the top bar's pill keeps it. */}
      {inConsole && <span className="compliance-tag">Compliance</span>}
    </div>
  )
}

function RailCard({ name }: { name: string }) {
  return (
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
  )
}

/** The card's skeleton while the entity's name loads: the same box and line heights, so nothing moves when it arrives. */
function CardPlaceholder({ rail }: { rail: boolean }) {
  if (rail) return <Skeleton className="mt-1 size-8 rounded-lg" />

  return (
    <span aria-hidden="true" className="entity-card">
      <Skeleton className="size-8 shrink-0 rounded-lg" />
      <span className="flex flex-1 flex-col gap-px">
        <span className="flex h-5 items-center">
          <Skeleton className="h-3.5 w-24" />
        </span>
        <span className="flex h-4 items-center">
          <Skeleton className="h-3 w-16" />
        </span>
      </span>
    </span>
  )
}

/** The entity card, which waits for `card`: it's missing while the entity's details load. */
/** The card as it looks, with nothing to open: the shell it's in is about to be replaced, and an open switcher with it. */
function StillCard({ rail, card }: { rail: boolean; card: Card }) {
  if (rail) {
    return (
      <span aria-hidden="true" className="mt-1">
        <EntityTile name={card.name} />
      </span>
    )
  }

  return (
    <span aria-hidden="true" className="entity-card">
      <CardFace name={card.name} caption={card.caption} />
    </span>
  )
}

function EntityCard({ rail, card, still }: { rail: boolean; card?: Card; still?: boolean }) {
  if (!card) return <CardPlaceholder rail={rail} />
  if (still) return <StillCard rail={rail} card={card} />
  if (rail) return <RailCard name={card.name} />

  return <SwitcherCard name={card.name} caption={card.caption} />
}

function HealthLine({ rail }: { rail: boolean }) {
  const { status } = useConnection()
  const { label, dot } = HEALTH_LINE[status]

  return (
    <RailTip rail={rail} label={label}>
      <div
        role="status"
        aria-label={rail ? label : undefined}
        className={cn('sidebar-quiet flex h-7 items-center gap-2 px-2.5 text-caption', rail && 'justify-center px-0')}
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

/** The console's items, an entity's banking screens, or the global level's. */
function itemsFor(inConsole: boolean, entityId: string | undefined) {
  if (inConsole) return CONSOLE_ITEMS
  if (entityId) return entityItems(entityId)

  return GLOBAL_ITEMS
}

type SidebarProps = {
  /** The Compliance console's sidebar: dark, with its own items and no entity card. */
  inConsole?: boolean
  /** The entity whose banking screens are open, known from the address; none at the global level. */
  entityId?: string
  /** The entity card's lines; missing while they load. */
  card?: Card
  /** In the loading shell: the card only shows, since that shell and an open switcher are about to be replaced. */
  still?: boolean
  rail: boolean
  /** Absent when the window is too narrow for the full sidebar. */
  onToggleRail?: () => void
  /** The page's trail, which marks its nav item active. */
  trail?: Trail
}

export function Sidebar({ inConsole = false, entityId, card, still, rail, onToggleRail, trail }: SidebarProps) {
  const items = itemsFor(inConsole, entityId)

  return (
    <nav aria-label="Main" className={cn('sidebar', inConsole && 'sidebar-console', rail ? 'w-18 items-center' : 'w-60')}>
      {onToggleRail && <CollapseButton rail={rail} onToggle={onToggleRail} />}
      <LogoLink rail={rail} inConsole={inConsole} />
      {!inConsole && <EntityCard rail={rail} card={card} still={still} />}

      <div className={cn('flex flex-col gap-0.5', rail && 'w-full')}>
        {items.map((item) => (
          <NavLink key={item.label} item={item} rail={rail} trail={trail} />
        ))}
      </div>

      <div className="flex-1" />
      <hr className={cn('sidebar-rule', rail ? 'w-10' : 'w-full')} />
      <div className={cn('flex flex-col gap-0.5', rail && 'w-full')}>
        <HealthLine rail={rail} />
        {FOOTER_ITEMS.map((item) => (
          <NavLink key={item.label} item={item} rail={rail} />
        ))}
      </div>
    </nav>
  )
}
