import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { CountBadge } from '@/web/components/badges'
import { cn } from '@/web/lib/utils'
import type { NavItem, Trail } from '../nav-items'
import { RailTip } from './rail-tip'

interface NavLinkProps {
  item: NavItem
  rail: boolean
  trail?: Trail
  onNavigate?: () => void
}

export function NavLink({ item, rail, trail, onNavigate }: NavLinkProps) {
  const Icon = item.icon
  const countClass = rail ? 'absolute inset-e-1.5 top-0.5 h-4 min-w-4 px-1 text-[10px]' : 'ms-auto'

  return (
    <RailTip rail={rail} label={item.label}>
      <Link
        {...item.link}
        // A page's filters are in its address too; it is still the same page.
        activeOptions={{ exact: item.exact, includeSearch: false }}
        aria-current={item.trail && item.trail === trail ? 'page' : undefined}
        aria-label={rail ? item.label : undefined}
        onClick={onNavigate}
        className={cn('nav-item', rail ? 'nav-item-rail' : 'nav-item-tab')}
      >
        <Icon aria-hidden="true" strokeWidth={1.75} />
        {!rail && <span>{item.label}</span>}
        {item.count ? <CountBadge count={item.count} className={countClass} /> : null}
        {item.locked && !rail && (
          <>
            {' '}
            <Lock role="img" aria-label="Locked in preview" className="ms-auto size-3 opacity-70" />
          </>
        )}
      </Link>
    </RailTip>
  )
}
