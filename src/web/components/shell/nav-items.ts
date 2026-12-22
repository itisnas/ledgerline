import { linkOptions, type LinkOptions } from '@tanstack/react-router'
import {
  ArrowLeftRight,
  ArrowUpRight,
  BookUser,
  CheckCheck,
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
import type { ShellEntity } from '@/web/lib/static-shell'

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
  /** Also active on pages in this trail. */
  trail?: Trail
}

/** Sidebar items at the global level: all the user's entities. */
export const GLOBAL_ITEMS: NavItem[] = [
  { label: 'Dashboard', icon: LayoutDashboard, link: linkOptions({ to: '/' }), exact: true },
  { label: 'Applications', icon: ClipboardList, link: linkOptions({ to: '/applications' }), trail: 'applications' },
]

/** Sidebar items at the entity level: one entity's banking screens, in the spec's order. */
export function entityItems(entity: ShellEntity): NavItem[] {
  const params = { entityId: entity.id }

  return [
    { label: 'Dashboard', icon: LayoutDashboard, link: linkOptions({ to: '/e/$entityId', params }), exact: true },
    { label: 'Accounts', icon: Landmark, link: linkOptions({ to: '/e/$entityId/accounts', params }) },
    { label: 'Payments', icon: ArrowUpRight, link: linkOptions({ to: '/e/$entityId/payments', params }) },
    { label: 'Approvals', icon: CheckCheck, link: linkOptions({ to: '/e/$entityId/approvals', params }), count: entity.approvals },
    { label: 'Trades', icon: ArrowLeftRight, link: linkOptions({ to: '/e/$entityId/trades', params }) },
    { label: 'Transactions', icon: List, link: linkOptions({ to: '/e/$entityId/transactions', params }) },
    { label: 'Bills', icon: Receipt, link: linkOptions({ to: '/e/$entityId/bills', params }) },
    { label: 'Invoices', icon: FileText, link: linkOptions({ to: '/e/$entityId/invoices', params }) },
    { label: 'User admin', icon: Users, link: linkOptions({ to: '/e/$entityId/users', params }) },
    { label: 'Payees', icon: BookUser, link: linkOptions({ to: '/e/$entityId/payees', params }) },
  ]
}

/** Pinned to the bottom of the sidebar at every level. */
export const FOOTER_ITEMS: NavItem[] = [
  { label: 'Legal', icon: Scale, link: linkOptions({ to: '/legal' }) },
  { label: 'Help & Support', icon: CircleHelp, link: linkOptions({ to: '/help' }) },
]
