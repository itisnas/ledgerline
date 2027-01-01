import type { EntityType } from '@/contract'

/** How an entity's type reads under its name (canvas EntityDash: "Private limited company"). */
export const TYPE_LABEL: Record<EntityType, string> = {
  company: 'Private limited company',
  sole_trader: 'Sole trader',
  sub_account: 'Sub-account',
  fintech: 'Fintech',
  fund: 'Fund',
  llp: 'Limited liability partnership',
}
