import { Tag } from '@/web/components/badges'
import { Logo } from '@/web/components/logo'
import { ThemeSwitch } from '@/web/components/theme-switch'
import { useResolvedTheme } from '@/web/lib/preferences'
import { useTabTitle } from '@/web/lib/tab-title'
import { ButtonSection, MoneySection, StatusSection, ToastSection } from './components'
import { ColourSection, LogoSection, TypeSection } from './foundations'
import { PanelSection } from './panels'

// Matches canvas board 0 ("Design system").

function PageHeader({ themeName }: { themeName: string }) {
  return (
    <header className="flex items-end justify-between gap-6 border-b border-line pb-6">
      <div className="flex flex-col gap-3">
        <Logo />
        <h1 className="font-serif text-display font-semibold tracking-[-0.01em]">Design system</h1>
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
    // `key` re-reads the computed token values when the theme flips.
    <main key={theme} className="flex flex-col gap-12 p-12">
      <PageHeader themeName={themeName} />
      <LogoSection />
      <ColourSection themeName={themeName} />
      <TypeSection />
      <ButtonSection />
      <StatusSection />
      <MoneySection />
      <PanelSection />
      <ToastSection />
      <p className="text-caption text-ink-muted">All data is fictional.</p>
    </main>
  )
}
