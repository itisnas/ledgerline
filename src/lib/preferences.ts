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

/** Saved for the inline script in index.html, which applies it before first paint. Right to left shows the app in Arabic layout, so screen readers switch language too. */
export function setDirection(dir: Direction) {
  localStorage.setItem(DIR_KEY, dir)
  document.documentElement.dir = dir
  document.documentElement.lang = dir === 'rtl' ? 'ar' : 'en'
}

/** System follows prefers-color-scheme live. Call once at start-up. */
export function watchSystemTheme() {
  darkQuery().addEventListener('change', applyTheme)
}

/** Theme and direction live on <html>, so components follow it rather than keeping their own copy. */
function subscribeToHtml(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'dir'] })
  return () => observer.disconnect()
}

/** The theme actually showing, whatever the preference. */
export function useResolvedTheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribeToHtml, () =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )
}

export function useDirectionPreference(): Direction {
  return useSyncExternalStore(subscribeToHtml, () => (document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'))
}
