import type { ReactNode } from 'react'
import { Logo, LogoMark } from '@/components/logo'
import { cn } from '@/lib/utils'
import {
  getThemePreference,
  setThemePreference,
  useResolvedTheme,
  type ThemePreference,
} from '@/lib/preferences'
import { useState } from 'react'

// Matches canvas board 0 ("Design system"). Components join it in slice 0.3.

const TOKENS: [name: string, cssVar: string][] = [
  ['paper', '--paper'],
  ['surface', '--surface'],
  ['surface-raised', '--surface-raised'],
  ['line', '--line'],
  ['ink-900', '--ink'],
  ['ink-500', '--ink-muted'],
  ['primary fill', '--primary-fill'],
  ['primary hover', '--primary-hover'],
  ['primary text', '--primary-text'],
  ['primary tint', '--primary-tint'],
  ['on-primary', '--on-primary'],
  ['brass', '--brass'],
  ['on-brass', '--on-brass'],
  ['brass tint', '--brass-tint'],
  ['control border', '--control'],
  ['skeleton', '--skeleton'],
]

const SEMANTIC: [name: string, fg: string, bg: string][] = [
  ['Success', '--success', '--success-bg'],
  ['Info', '--info', '--info-bg'],
  ['Warning', '--warning', '--warning-bg'],
  ['Danger', '--danger', '--danger-bg'],
  ['Neutral', '--neutral', '--neutral-bg'],
]

const BANDS = ['--band-1', '--band-2', '--band-3', '--band-4']

const TYPE: { name: string; sample: ReactNode; spec: string }[] = [
  {
    name: 'Page title',
    sample: <span className="font-serif text-page font-semibold tracking-[-0.01em]">Payments</span>,
    spec: 'Fraunces 600 · 28/36',
  },
  {
    name: 'Greeting, success, big balance',
    sample: <span className="font-serif text-[36px] leading-[44px] font-semibold tracking-[-0.01em]">Hello, Andrew.</span>,
    spec: 'Fraunces 600 · 28–40',
  },
  {
    name: 'Section title',
    sample: <span className="text-section font-semibold">Your accounts</span>,
    spec: 'Geist 600 · 17/24',
  },
  {
    name: 'Card title',
    sample: <span className="text-card-title font-semibold">Recent payments</span>,
    spec: 'Geist 600 · 14/20',
  },
  {
    name: 'Body',
    sample: <span className="text-body">Payments up to 10,000.00 GBP need one approval. Above that, two from different people.</span>,
    spec: 'Geist 400 · 14/21',
  },
  {
    name: 'Table text, dense labels',
    sample: <span className="text-table">Northwind Traders Ltd · Invoice NW-2291 · 14/12/26 at 08:22</span>,
    spec: 'Geist 400 · 13/20',
  },
  {
    name: 'Caption',
    sample: <span className="text-caption font-medium text-ink-muted">Balance estimate · Last updated 14:32</span>,
    spec: 'Geist 500 · 12/16',
  },
  {
    name: 'Account card caption (only uppercase)',
    sample: <span className="text-over font-medium tracking-[0.06em] text-ink-muted uppercase">IBAN</span>,
    spec: 'Geist 500 · 11/16 · +0.06em',
  },
  {
    name: 'Mono',
    sample: <bdi className="font-mono text-table">GB29 LDGR 4012 3456 7890 12 · LDGRGB2L · PAY-10482</bdi>,
    spec: 'Geist Mono 400 · 12–13',
  },
  {
    name: 'Amounts',
    sample: <bdi className="text-[24px] font-semibold tabular-nums">
      1,245,987.50 <span className="text-body font-medium text-ink-muted">GBP</span>
      <span className="ms-6 text-success">+4,200.00</span>
      <span className="ms-6">{'\u2212'}1,111.11</span>
    </bdi>,
    spec: 'tabular-nums · true minus U+2212',
  },
]

function tokenValue(cssVar: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim().toUpperCase()
}

const card = 'rounded-[12px] border border-line bg-surface shadow-card'
const label = 'text-caption font-medium text-ink-muted'

function Section({ n, title, note, children }: { n: string; title: string; note: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-baseline gap-3 border-b border-line pb-2.5">
        <span className="font-mono text-caption text-ink-muted">{n}</span>
        <h2 className="text-section font-semibold">{title}</h2>
        <span className={label}>{note}</span>
      </div>
      {children}
    </section>
  )
}

function ThemeSwitch() {
  const [pref, setPref] = useState<ThemePreference>(getThemePreference)
  return (
    <div role="radiogroup" aria-label="Theme" className="inline-flex gap-0.5 rounded-[9px] bg-neutral-bg p-0.5">
      {(['light', 'dark', 'system'] as const).map((t) => (
        <button
          key={t}
          role="radio"
          aria-checked={pref === t}
          onClick={() => {
            setThemePreference(t)
            setPref(t)
          }}
          className="h-[26px] rounded-[7px] px-2.5 text-[12.5px] font-medium text-ink-muted capitalize aria-checked:bg-surface aria-checked:text-ink aria-checked:shadow-[0_1px_2px_rgb(21_23_28/0.08)]"
        >
          {t}
        </button>
      ))}
    </div>
  )
}

export function DesignSystemPage() {
  const theme = useResolvedTheme()
  const themeName = theme === 'dark' ? 'Dark' : 'Light'
  const tag = 'inline-flex h-5 items-center rounded-full bg-neutral-bg px-[7px] text-[11.5px] font-medium text-neutral'

  return (
    // `key` re-reads computed token values when the theme flips.
    <main key={theme} className="flex flex-col gap-12 p-12">
      <header className="flex items-end justify-between gap-6 border-b border-line pb-6">
        <div className="flex flex-col gap-3">
          <Logo />
          <h1 className="font-serif text-display font-semibold tracking-[-0.01em]">Design system</h1>
          <p className="max-w-[640px] text-ink-muted">
            Tokens, type and components for Ledgerline. Every component maps one-to-one onto shadcn/ui on Base UI in the
            Rhea style. Every line accounted for.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className={tag}>{themeName}</span>
          <span className={tag}>v0.1 · 20/12/26</span>
          <ThemeSwitch />
        </div>
      </header>

      <Section
        n="01"
        title="Logo"
        note="24px mark: a brass note head on a ledger line, the short line music uses to write beyond the staff. No tile, no container. Wordmark Fraunces 600, −0.02em."
      >
        <div className="grid grid-cols-3 gap-4">
          <div className={`${card} grid h-40 place-items-center`}>
            <Logo />
          </div>
          <div className={cn(card, 'grid h-40 place-items-center border-primary-fill bg-primary-fill text-on-primary')}>
            <Logo />
          </div>
          <div className={`${card} flex h-40 items-center justify-center gap-8`}>
            <LogoMark className="size-12" />
            <div className="flex flex-col gap-1">
              <span className={label}>Mark only</span>
              <span className="text-table">Favicon, collapsed rail, avatars</span>
            </div>
          </div>
        </div>
      </Section>

      <Section n="02" title="Colour tokens" note={`${themeName} values. Colour carries meaning only.`}>
        <div className="grid grid-cols-8 gap-4">
          {TOKENS.map(([name, v]) => (
            <div key={v} className="flex flex-col gap-1.5">
              <div className="h-14 rounded-[10px] border border-line" style={{ background: `var(${v})` }} />
              <span className="text-table font-medium">{name}</span>
              <bdi className="font-mono text-[11.5px] text-ink-muted">{tokenValue(v)}</bdi>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-4">
          {SEMANTIC.map(([name, fg, bg]) => (
            <div key={name} className={`${card} overflow-hidden`}>
              <div
                className="flex h-11 items-center px-3.5 text-table font-semibold"
                style={{ background: `var(${bg})`, color: `var(${fg})` }}
              >
                {name}
              </div>
              <bdi className="block px-3.5 py-2.5 font-mono text-[12.5px] text-ink-muted">
                {tokenValue(fg)} on {tokenValue(bg)}
              </bdi>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-4">
          <span className={`${label} w-[140px]`}>Account card bands</span>
          <div className="flex gap-2">
            {BANDS.map((v) => (
              <span key={v} className="h-3 w-14 rounded-[3px]" style={{ background: `var(${v})` }} />
            ))}
          </div>
          <bdi className="font-mono text-[12.5px] text-ink-muted">{BANDS.map(tokenValue).join(' · ')}</bdi>
          <span className="flex-1" />
          <span className={label}>Compliance sidebar</span>
          <span className="h-6 w-14 rounded-md bg-compliance-sidebar" />
          <bdi className="font-mono text-[12.5px] text-ink-muted">{tokenValue('--compliance-sidebar')}</bdi>
        </div>
      </Section>

      <Section
        n="03"
        title="Typography"
        note="Fraunces only for headline moments. Geist for interface. Geist Mono for bank details and IDs. Tabular figures for every amount. Sentence case."
      >
        <div className={card}>
          {TYPE.map(({ name, sample, spec }) => (
            <div
              key={name}
              className="grid grid-cols-[220px_1fr_260px] items-center gap-4 border-b border-line p-4 last:border-b-0"
            >
              <span className={label}>{name}</span>
              {sample}
              <span className="font-mono text-[12.5px] text-ink-muted">{spec}</span>
            </div>
          ))}
        </div>
      </Section>

      <p className="text-caption text-ink-muted">All data is fictional.</p>
    </main>
  )
}
