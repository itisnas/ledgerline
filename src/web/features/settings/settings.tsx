import type { ReactNode } from 'react'
import { ThemeSwitch } from '@/web/components/theme-switch'
import { PageHeader } from '@/web/components/page-header'

interface PreferenceRowProps {
  title: string
  hint: string
  children: ReactNode
}

function PreferenceRow({ title, hint, children }: PreferenceRowProps) {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line py-4.5 first:pt-0 last:border-b-0 last:pb-0">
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
      <section
        aria-label="Preferences"
        className="flex max-w-190 flex-col rounded-card border border-line bg-surface p-5 shadow-card"
      >
        <PreferenceRow title="Theme" hint="System follows your device setting">
          <ThemeSwitch />
        </PreferenceRow>
      </section>
    </>
  )
}
