import { useState, useSyncExternalStore } from 'react'

// Must match the inline script in index.html.
export type ThemePreference = 'light' | 'dark' | 'system'

const THEME_KEY = 'ledgerline-theme'
const darkQuery = () => matchMedia('(prefers-color-scheme: dark)')

export function getThemePreference(): ThemePreference {
  const t = localStorage.getItem(THEME_KEY)

  return t === 'light' || t === 'dark' ? t : 'system'
}

function applyTheme() {
  const t = getThemePreference()
  document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && darkQuery().matches))
}

export function setThemePreference(t: ThemePreference) {
  localStorage.setItem(THEME_KEY, t)
  applyTheme()
}

/** System follows prefers-color-scheme live. Call once at start-up. */
export function watchSystemTheme() {
  darkQuery().addEventListener('change', applyTheme)
}

/** The theme lives on <html>, so components follow it rather than keeping their own copy. */
function subscribeToHtml(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

  return () => observer.disconnect()
}

/** The theme actually showing, whatever the preference. */
export function useResolvedTheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribeToHtml, () =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )
}

/** The saved theme choice, and how to change it: the page follows at once. */
export function useThemePreference() {
  const [pref, setPref] = useState<ThemePreference>(getThemePreference)

  const choose = (t: ThemePreference) => {
    setThemePreference(t)
    setPref(t)
  }

  return { pref, choose }
}

export type ThemeOption = { value: ThemePreference; label: string }

export const THEME_OPTIONS: ThemeOption[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]
