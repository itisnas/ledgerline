import type { ReactNode } from 'react'
import { DirectionSwitch } from '@/components/direction-switch'
import { ThemeSwitch } from '@/components/theme-switch'
import { PageHeader } from '@/components/page-header'

function PreferenceRow({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line py-[18px] first:pt-0 last:border-b-0 last:pb-0">
      <div className="flex flex-col">
        <span className="text-table font-semibold">{title}</span>
        <span className="text-caption text-ink-muted">{hint}</span>
      </div>
      {children}
    </div>
  )
}

// ponytail: Preferences only. Profile and Security tabs, date format and display currency arrive in slice 8.6.
export function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <section aria-label="Preferences" className="flex max-w-[760px] flex-col rounded-[12px] border border-line bg-surface p-5 shadow-card">
        <PreferenceRow title="Theme" hint="System follows your device setting">
          <ThemeSwitch />
        </PreferenceRow>
        <PreferenceRow title="Text direction" hint="Right to left mirrors the layout. Amounts, IBANs and dates stay left to right.">
          <DirectionSwitch />
        </PreferenceRow>
      </section>
    </>
  )
}
