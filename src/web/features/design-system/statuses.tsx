import { ROLE } from '@/contract'
import { CountBadge, RoleBadge, StatusBadge, Tag } from '@/web/components/badges'
import { statusesWithTone, TONES } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

export function StatusSection() {
  return (
    <Section
      n="05"
      title="Status colours and badges"
      note="Every status uses exactly one colour, everywhere it appears. Status colour only on small badges and banners."
    >
      <div className={cn(CARD, 'px-4 py-2')}>
        {TONES.map((tone) => (
          <div
            key={tone}
            className="grid grid-cols-[120px_1fr] items-center gap-3 border-b border-line py-3 last:border-b-0"
          >
            <span className={cn(LABEL, 'capitalize')}>{tone}</span>
            <div className="flex flex-wrap items-center gap-2">
              {statusesWithTone(tone).map((status) => (
                <StatusBadge key={status} status={status} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(LABEL, 'me-2')}>Count · role · tag</span>
        <CountBadge count={4} />
        <CountBadge count={26} />
        <RoleBadge role={ROLE.administrator} />
        <RoleBadge role={ROLE.approver} />
        <RoleBadge role={ROLE.reviewer} />
        <RoleBadge role={ROLE.viewer} />
        <Tag>Sample</Tag>
        <Tag>5 currencies</Tag>
      </div>
    </Section>
  )
}
