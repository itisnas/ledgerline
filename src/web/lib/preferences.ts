import { useSyncExternalStore } from 'react'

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

/** Whatever shows the choice. <html> can't tell them: choosing Light when System is already light changes nothing there. */
const choiceListeners = new Set<() => void>()

function subscribeToChoice(onChange: () => void) {
  choiceListeners.add(onChange)

  return () => choiceListeners.delete(onChange)
}

export function setThemePreference(t: ThemePreference) {
  localStorage.setItem(THEME_KEY, t)
  applyTheme()
  choiceListeners.forEach((onChange) => onChange())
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

/** The saved theme choice, wherever it was made. */
export function useThemePreference() {
  return useSyncExternalStore(subscribeToChoice, getThemePreference)
}

export type ThemeOption = { value: ThemePreference; label: string }

export const THEME_OPTIONS: ThemeOption[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]
