import { linkOptions, type LinkOptions } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookUser,
  CheckCheck,
  CircleHelp,
  ClipboardList,
  Clock,
  FileText,
  GitBranch,
  Landmark,
  LayoutDashboard,
  List,
  Receipt,
  Scale,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { PENDING_REQUESTS } from './static-shell'

/** A section of the app that pages belong under, e.g. an application's overview is under Applications. */
export type Trail = 'applications'

export type NavItem = {
  label: string
  icon: LucideIcon
  link: LinkOptions
  /** A brass count badge, e.g. items awaiting approval. */
  count?: number
  /** Active only on this exact route, not its children (the dashboards). */
  exact?: boolean
  /** In a preview: it opens, with nothing in it to change. */
  locked?: boolean
  /** Also active on pages in this trail. */
  trail?: Trail
}

/** Sidebar items at the global level: all the user's entities. */
export const GLOBAL_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, link: linkOptions({ to: '/' }), exact: true },
  { label: 'Applications', icon: ClipboardList, link: linkOptions({ to: '/applications' }), trail: 'applications' },
]

/**
 * Sidebar items at the entity level: one entity's banking screens, in the spec's order, with what waits for the
 * user's approval once it's known. A preview locks all but its dashboard.
 */
export function entityItems(entityId: string, approvals: number | undefined, preview = false): NavItem[] {
  const params = { entityId }
  const dashboard: NavItem = {
    label: 'Dashboard',
    icon: LayoutDashboard,
    link: linkOptions({ to: '/entities/$entityId', params }),
    exact: true,
  }
  const screens: NavItem[] = [
    { label: 'Accounts', icon: Landmark, link: linkOptions({ to: '/entities/$entityId/accounts', params }) },
    { label: 'Payments', icon: ArrowUpRight, link: linkOptions({ to: '/entities/$entityId/payments', params }) },
    {
      label: 'Approvals',
      icon: CheckCheck,
      link: linkOptions({ to: '/entities/$entityId/approvals', params }),
      count: approvals,
    },
    { label: 'Trades', icon: ArrowLeftRight, link: linkOptions({ to: '/entities/$entityId/trades', params }) },
    { label: 'Transactions', icon: List, link: linkOptions({ to: '/entities/$entityId/transactions', params }) },
    { label: 'Bills', icon: Receipt, link: linkOptions({ to: '/entities/$entityId/bills', params }) },
    { label: 'Invoices', icon: FileText, link: linkOptions({ to: '/entities/$entityId/invoices', params }) },
    { label: 'User admin', icon: Users, link: linkOptions({ to: '/entities/$entityId/users', params }) },
    { label: 'Payees', icon: BookUser, link: linkOptions({ to: '/entities/$entityId/payees', params }) },
  ]

  return [dashboard, ...screens.map((item) => ({ ...item, locked: preview }))]
}

/**
 * The Compliance console's sidebar, with the queue's unassigned cases once they're known (spec: Compliance shell;
 * canvas Sidebar, compliance level).
 */
export function consoleItems(unassigned: number | undefined): NavItem[] {
  return [
    { label: 'Overview', icon: LayoutDashboard, link: linkOptions({ to: '/compliance' }), exact: true },
    {
      label: 'Applications',
      icon: ClipboardList,
      link: linkOptions({ to: '/compliance/applications' }),
      count: unassigned,
    },
    {
      label: 'Sub-account requests',
      icon: GitBranch,
      link: linkOptions({ to: '/compliance/requests' }),
      count: PENDING_REQUESTS,
    },
    { label: 'Audit log', icon: Clock, link: linkOptions({ to: '/compliance/audit' }) },
  ]
}

/** Pinned to the bottom of the sidebar at every level. */
export const FOOTER_ITEMS: NavItem[] = [
  { label: 'Legal', icon: Scale, link: linkOptions({ to: '/legal' }) },
  { label: 'Help & Support', icon: CircleHelp, link: linkOptions({ to: '/help' }) },
]
