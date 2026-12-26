import type { EntityType } from '@/contract'

/** How an entity's type reads under its name (canvas EntityDash: "Private limited company"). */
export const TYPE_LABEL: Record<EntityType, string> = {
  Company: 'Private limited company',
  'Sole trader': 'Sole trader',
  'Sub-account': 'Sub-account',
  Fintech: 'Fintech',
  Fund: 'Fund',
  LLP: 'Limited liability partnership',
}
