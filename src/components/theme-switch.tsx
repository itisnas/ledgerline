import { useState } from 'react'
import { Segmented } from '@/components/segmented'
import { getThemePreference, setThemePreference, type ThemePreference } from '@/lib/preferences'

/** Light · Dark · System. */
export function ThemeSwitch({ className }: { className?: string }) {
  const [pref, setPref] = useState<ThemePreference>(getThemePreference)
  return (
    <Segmented
      label="Theme"
      value={pref}
      className={className}
      options={[
        { value: 'light', label: 'Light' },
        { value: 'dark', label: 'Dark' },
        { value: 'system', label: 'System' },
      ]}
      onChange={(t) => {
        setThemePreference(t)
        setPref(t)
      }}
    />
  )
}
