import { Segmented } from '@/web/components/segmented'
import { THEME_OPTIONS, useThemePreference } from '@/web/lib/preferences'

/** Light · Dark · System. */
export function ThemeSwitch() {
  const { pref, choose } = useThemePreference()

  return (
    <Segmented
      label="Theme"
      value={pref}
      options={THEME_OPTIONS}
      onChange={choose}
    />
  )
}
