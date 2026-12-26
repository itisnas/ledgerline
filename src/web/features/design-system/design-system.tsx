import { Tag } from '@/web/components/badges'
import { Logo } from '@/web/components/logo'
import { ThemeSwitch } from '@/web/components/theme-switch'
import { useResolvedTheme } from '@/web/lib/preferences'
import { useTabTitle } from '@/web/lib/tab-title'
import { AccountCardSection } from './account-cards'
import { ButtonSection } from './buttons'
import { MoneySection } from './money'
import { StatusSection } from './statuses'
import { ToastSection } from './toasts'
import { ColourSection, LogoSection, TypeSection } from './foundations'
import { FormControlSection } from './form-controls'
import { OverlaySection } from './overlays'
import { PanelSection } from './panels'
import { TableSection } from './tables'

// Matches canvas board 0 ("Design system").

function PageHeader({ themeName }: { themeName: string }) {
  return (
    <header className="flex items-end justify-between gap-6 border-b border-line pb-6">
      <div className="flex flex-col gap-3">
        <Logo />
        <h1 className="font-serif text-display font-semibold tracking-title">Design system</h1>
        <p className="max-w-160 text-ink-muted">
          Tokens, type and components for Ledgerline. Every component maps one-to-one onto shadcn/ui on Base UI in the
          Rhea style. Every line accounted for.
        </p>
      </div>
      <div className="flex items-center gap-2">
        <Tag>{themeName}</Tag>
        <Tag>v0.1 · 20/12/26</Tag>
        <ThemeSwitch />
      </div>
    </header>
  )
}

export function DesignSystemPage() {
  const theme = useResolvedTheme()
  const themeName = theme === 'dark' ? 'Dark' : 'Light'
  useTabTitle(['Design system'])

  return (
    // `key` re-reads the computed token values when the theme flips. Zoomed in, the page scrolls sideways rather than
    // squash its rows of states: 1000px is the app's narrowest window, 1024px, less room for a scrollbar.
    <main key={theme} id="content" tabIndex={-1} className="flex min-w-250 flex-col gap-12 p-12 outline-none">
      <PageHeader themeName={themeName} />
      <LogoSection />
      <ColourSection themeName={themeName} />
      <TypeSection />
      <ButtonSection />
      <StatusSection />
      <FormControlSection />
      <MoneySection />
      <AccountCardSection />
      <TableSection />
      <OverlaySection />
      <PanelSection />
      <ToastSection />
      <p className="text-caption text-ink-muted">All data is fictional.</p>
    </main>
  )
}
