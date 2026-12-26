import { Segmented } from '@/web/components/segmented'
import { setThemePreference, THEME_OPTIONS, useThemePreference } from '@/web/lib/preferences'

/** Light · Dark · System. */
export function ThemeSwitch() {
  return <Segmented label="Theme" value={useThemePreference()} options={THEME_OPTIONS} onChange={setThemePreference} />
}
