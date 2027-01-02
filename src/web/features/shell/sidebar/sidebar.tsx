import { useRequestsInReview, useUnassigned } from '@/web/features/compliance'
import { cn } from '@/web/lib/utils'
import { useApprovals } from '../approvals'
import { useConnection, type ConnectionStatus } from '../connection-status'
import { EntityCard, type Card } from './entity-card'
import { ComplianceTag, LogoLink } from './logo-link'
import { consoleItems, entityItems, FOOTER_ITEMS, GLOBAL_ITEMS, type Trail } from '../nav-items'
import { NavLink } from './nav-link'
import { RailTip } from './rail-tip'

const HEALTH_LINE: Record<ConnectionStatus, { label: string; dot: string }> = {
  unknown: { label: 'All systems normal', dot: 'bg-success' },
  ok: { label: 'All systems normal', dot: 'bg-success' },
  degraded: { label: 'Degraded', dot: 'bg-warning' },
  down: { label: 'Outage', dot: 'bg-danger' },
}

function HealthLine({ rail }: { rail: boolean }) {
  const { status } = useConnection()
  const { label, dot } = HEALTH_LINE[status]

  return (
    <RailTip rail={rail} label={label}>
      <div
        role="status"
        aria-label={rail ? label : undefined}
        className={cn(
          'flex h-7 items-center gap-2 px-2.5 text-caption text-ink-muted',
          rail && 'w-full justify-center px-0',
        )}
      >
        <span className={cn('size-2 shrink-0 rounded-full', dot)} />
        {!rail && <span>{label}</span>}
      </div>
    </RailTip>
  )
}

/** The console's items, an entity's banking screens, or the global level's. */
function useItems(inConsole: boolean, entityId: string | undefined, preview?: boolean) {
  const approvals = useApprovals(entityId)
  const unassigned = useUnassigned()
  const requests = useRequestsInReview()

  if (inConsole) return consoleItems(unassigned, requests)
  if (entityId) return entityItems(entityId, approvals, preview)

  return GLOBAL_ITEMS
}

export interface SidebarProps {
  /** The Compliance console's sidebar: its own items, a brass tag and no entity card. */
  inConsole?: boolean
  /** The entity whose banking screens are open, known from the address; none at the global level. */
  entityId?: string
  /** The entity card's lines; missing while they load. */
  card?: Card
  /** In the loading shell: the card only shows, since that shell and an open switcher are about to be replaced. */
  still?: boolean
  /** Collapsed to the floating rail. */
  rail: boolean
  /** The page's trail, which marks its nav item active. */
  trail?: Trail
  /** In the sheet on a narrow window: following a link closes it. */
  onNavigate?: () => void
}

export function Sidebar({ inConsole = false, entityId, card, still, rail, trail, onNavigate }: SidebarProps) {
  const items = useItems(inConsole, entityId, card?.preview)
  const list = cn('flex flex-col gap-0.5', rail && 'w-full items-center')

  return (
    <nav aria-label="Main" className={cn(rail ? 'sidebar-rail' : 'sidebar', inConsole && 'sidebar-console')}>
      <LogoLink rail={rail} inConsole={inConsole} onNavigate={onNavigate} />
      {inConsole && !rail && <ComplianceTag />}
      {!inConsole && <EntityCard rail={rail} card={card} still={still} />}

      <div className={list}>
        {items.map((item) => (
          <NavLink key={item.label} item={item} rail={rail} trail={trail} onNavigate={onNavigate} />
        ))}
      </div>

      <div className="flex-1" />
      <hr className={cn('border-line', rail ? 'w-8' : 'w-full')} />
      <div className={list}>
        <HealthLine rail={rail} />
        {FOOTER_ITEMS.map((item) => (
          <NavLink key={item.label} item={item} rail={rail} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  )
}
