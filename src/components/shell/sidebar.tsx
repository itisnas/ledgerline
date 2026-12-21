import { Link, linkOptions, type LinkOptions } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookUser,
  CheckCheck,
  ChevronLeft,
  ChevronsUpDown,
  CircleHelp,
  ClipboardList,
  FileText,
  Landmark,
  LayoutDashboard,
  List,
  Receipt,
  Scale,
  Users,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { useConnection } from '@/api/connection'
import { CountBadge } from '@/components/badges'
import { Logo, LogoMark } from '@/components/logo'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ENTITY_COUNT, type ShellEntity } from '@/lib/static-shell'
import { cn } from '@/lib/utils'

type Item = { link: LinkOptions; label: string; icon: LucideIcon; count?: number; exact?: boolean }

function globalItems(): Item[] {
  return [
    { link: linkOptions({ to: '/' }), label: 'Dashboard', icon: LayoutDashboard, exact: true },
    { link: linkOptions({ to: '/applications' }), label: 'Applications', icon: ClipboardList },
  ]
}

function entityItems(entity: ShellEntity): Item[] {
  const params = { entityId: entity.id }
  return [
    { link: linkOptions({ to: '/e/$entityId', params }), label: 'Dashboard', icon: LayoutDashboard, exact: true },
    { link: linkOptions({ to: '/e/$entityId/accounts', params }), label: 'Accounts', icon: Landmark },
    { link: linkOptions({ to: '/e/$entityId/payments', params }), label: 'Payments', icon: ArrowUpRight },
    { link: linkOptions({ to: '/e/$entityId/approvals', params }), label: 'Approvals', icon: CheckCheck, count: entity.approvals },
    { link: linkOptions({ to: '/e/$entityId/trades', params }), label: 'Trades', icon: ArrowLeftRight },
    { link: linkOptions({ to: '/e/$entityId/transactions', params }), label: 'Transactions', icon: List },
    { link: linkOptions({ to: '/e/$entityId/bills', params }), label: 'Bills', icon: Receipt },
    { link: linkOptions({ to: '/e/$entityId/invoices', params }), label: 'Invoices', icon: FileText },
    { link: linkOptions({ to: '/e/$entityId/users', params }), label: 'User admin', icon: Users },
    { link: linkOptions({ to: '/e/$entityId/payees', params }), label: 'Payees', icon: BookUser },
  ]
}

const ITEM =
  'relative flex h-[34px] items-center gap-[9px] rounded-lg px-2.5 text-table font-medium whitespace-nowrap text-ink-muted hover:bg-paper hover:text-ink [&_svg]:size-[18px] [&_svg]:shrink-0'
// Expanded: the active item is an index tab in the page colour, running into the page like a ledger divider.
const ACTIVE_TAB =
  'data-[status=active]:z-[1] data-[status=active]:-me-[13px] data-[status=active]:rounded-none data-[status=active]:rounded-s-lg data-[status=active]:border data-[status=active]:border-e-0 data-[status=active]:border-line data-[status=active]:bg-paper data-[status=active]:ps-[9px] data-[status=active]:pe-[23px] data-[status=active]:text-ink data-[status=active]:[&_svg]:text-primary-text'
// Rail: primary tint with a 3px bar on the start edge.
const ACTIVE_RAIL =
  'justify-center px-2.5 data-[status=active]:bg-primary-tint data-[status=active]:text-primary-text data-[status=active]:before:absolute data-[status=active]:before:inset-y-[7px] data-[status=active]:before:-start-3 data-[status=active]:before:w-[3px] data-[status=active]:before:rounded-[3px] data-[status=active]:before:bg-primary-text'

function RailTip({ rail, label, children }: { rail: boolean; label: string; children: React.ReactElement }) {
  if (!rail) return children
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="inline-end">{label}</TooltipContent>
    </Tooltip>
  )
}

function NavItem({ item, rail }: { item: Item; rail: boolean }) {
  const Icon = item.icon
  return (
    <RailTip rail={rail} label={item.label}>
      <Link
        {...item.link}
        activeOptions={{ exact: item.exact }}
        aria-label={rail ? item.label : undefined}
        className={cn(ITEM, rail ? ACTIVE_RAIL : ACTIVE_TAB)}
      >
        <Icon aria-hidden="true" strokeWidth={1.75} />
        {!rail && <span>{item.label}</span>}
        {item.count ? (
          <CountBadge
            count={item.count}
            className={rail ? 'absolute end-0.5 top-0.5 h-4 min-w-4 px-1 text-[10px]' : 'ms-auto'}
          />
        ) : null}
      </Link>
    </RailTip>
  )
}

function SwitcherCard({ entity }: { entity?: ShellEntity }) {
  const name = entity?.name ?? 'All entities'
  const caption = entity ? entity.role : `${ENTITY_COUNT} entities`
  // ponytail: the switcher popover arrives in slice 1.7.
  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-label={`Switch entity, current: ${name}, ${caption}`}
      className="flex w-full items-center gap-2.5 rounded-[10px] border border-line bg-surface px-2 py-[7px] text-start hover:bg-paper"
    >
      <EntityTile name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate text-table font-semibold">{name}</span>
        <span className="text-caption text-ink-muted">{caption}</span>
      </span>
      <ChevronsUpDown aria-hidden="true" className="size-4 text-ink-muted" />
    </button>
  )
}

function EntityTile({ name }: { name: string }) {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-tint text-body font-semibold text-primary-text">
      {name.charAt(0)}
    </span>
  )
}

function BottomLinks({ rail }: { rail: boolean }) {
  const links: Item[] = [
    { link: linkOptions({ to: '/legal' }), label: 'Legal', icon: Scale },
    { link: linkOptions({ to: '/help' }), label: 'Help & Support', icon: CircleHelp },
  ]
  const { status } = useConnection()
  const health = status === 'down' ? 'Outage' : status === 'degraded' ? 'Degraded' : 'All systems normal'
  const dot = status === 'down' ? 'bg-danger' : status === 'degraded' ? 'bg-warning' : 'bg-success'
  return (
    <div className="flex flex-col gap-0.5">
      <RailTip rail={rail} label={health}>
        <div
          role="status"
          aria-label={rail ? health : undefined}
          className={cn('flex h-7 items-center gap-2 px-2.5 text-caption text-ink-muted', rail && 'justify-center px-0')}
        >
          <span className={cn('size-2 shrink-0 rounded-full', dot)} />
          {!rail && <span>{health}</span>}
        </div>
      </RailTip>
      {links.map((l) => (
        <NavItem key={l.label} item={l} rail={rail} />
      ))}
    </div>
  )
}

export function Sidebar({
  entity,
  rail,
  onToggleRail,
}: {
  entity?: ShellEntity
  rail: boolean
  onToggleRail: () => void
}): ReactNode {
  const items = entity ? entityItems(entity) : globalItems()
  return (
    <nav
      aria-label="Main"
      className={cn(
        'sticky top-0 z-10 flex h-screen shrink-0 flex-col gap-4 border-e border-line bg-surface px-3 pt-4 pb-3',
        rail ? 'w-[72px] items-center' : 'w-60',
      )}
    >
      <button
        type="button"
        onClick={onToggleRail}
        aria-label={rail ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!rail}
        className="absolute top-5 -end-3 z-30 grid size-6 place-items-center rounded-full border border-line bg-surface text-ink-muted shadow-card hover:text-ink"
      >
        <ChevronLeft aria-hidden="true" className={cn('size-3.5 rtl:-scale-x-100', rail && 'rotate-180')} />
      </button>

      {rail ? (
        <>
          <Link to="/" aria-label="Ledgerline home" className="grid h-8 place-items-center rounded-md">
            <LogoMark />
          </Link>
          <RailTip rail label={entity?.name ?? 'All entities'}>
            <button type="button" aria-haspopup="menu" aria-label={`Switch entity, current: ${entity?.name ?? 'All entities'}`} className="mt-1 rounded-lg">
              <EntityTile name={entity?.name ?? 'All entities'} />
            </button>
          </RailTip>
        </>
      ) : (
        <>
          <Link to="/" aria-label="Ledgerline home" className="flex h-8 items-center self-start rounded-md px-1.5">
            <Logo />
          </Link>
          <SwitcherCard entity={entity} />
        </>
      )}

      <div className={cn('flex flex-col gap-0.5', rail ? 'w-full items-stretch' : '')}>
        {items.map((item) => (
          <NavItem key={item.label} item={item} rail={rail} />
        ))}
      </div>

      <div className="flex-1" />
      <hr className={cn('border-line', rail ? 'w-10' : 'w-full')} />
      <div className={rail ? 'w-full' : ''}>
        <BottomLinks rail={rail} />
      </div>
    </nav>
  )
}
