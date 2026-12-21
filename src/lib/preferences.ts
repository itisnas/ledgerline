import { useSyncExternalStore } from 'react'

// Must match the inline script in index.html.
export type ThemePreference = 'light' | 'dark' | 'system'
export type Direction = 'ltr' | 'rtl'

const THEME_KEY = 'ledgerline-theme'
const DIR_KEY = 'ledgerline-dir'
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

export function getDirection(): Direction {
  return localStorage.getItem(DIR_KEY) === 'rtl' ? 'rtl' : 'ltr'
}

export function setDirection(dir: Direction) {
  localStorage.setItem(DIR_KEY, dir)
  const d = document.documentElement
  d.dir = dir
  d.lang = dir === 'rtl' ? 'ar' : 'en'
}

/** System follows prefers-color-scheme live. Call once at start-up. */
export function watchSystemTheme() {
  darkQuery().addEventListener('change', applyTheme)
}

function subscribeToHtmlClass(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  return () => observer.disconnect()
}

/** The theme actually showing, whatever the preference. */
export function useResolvedTheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribeToHtmlClass, () =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )
}
