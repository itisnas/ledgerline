import type { ReactNode } from 'react'
import { Logo, LogoMark } from '@/web/components/logo'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

/** The current value of a CSS colour token, e.g. "#2E2733". */
function tokenValue(cssVar: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim().toUpperCase()
}

export function LogoSection() {
  return (
    <Section
      n="01"
      title="Logo"
      note="24px mark: one brass ledger line on an ink tile, 7px radius. One shape, so it reads at 16px and on the collapsed rail. Wordmark Fraunces 600, −0.02em."
    >
      <div className="grid grid-cols-3 gap-4">
        <div className={cn(CARD, 'grid h-40 place-items-center')}>
          <Logo />
        </div>
        <div className={cn(CARD, 'grid h-40 place-items-center border-primary-fill bg-primary-fill text-on-primary')}>
          <Logo />
        </div>
        <div className={cn(CARD, 'flex h-40 items-center justify-center gap-8')}>
          <LogoMark className="size-12" />
          <div className="flex flex-col gap-1">
            <span className={LABEL}>Mark only</span>
            <span className="text-table">Favicon, collapsed rail, avatars</span>
          </div>
        </div>
      </div>
    </Section>
  )
}

const TOKENS: { name: string; cssVar: string }[] = [
  { name: 'paper', cssVar: '--paper' },
  { name: 'surface', cssVar: '--surface' },
  { name: 'surface-raised', cssVar: '--surface-raised' },
  { name: 'line', cssVar: '--line' },
  { name: 'ink-900', cssVar: '--ink' },
  { name: 'ink-500', cssVar: '--ink-muted' },
  { name: 'primary fill', cssVar: '--primary-fill' },
  { name: 'primary hover', cssVar: '--primary-hover' },
  { name: 'primary text', cssVar: '--primary-text' },
  { name: 'primary tint', cssVar: '--primary-tint' },
  { name: 'on-primary', cssVar: '--on-primary' },
  { name: 'brass', cssVar: '--brass' },
  { name: 'on-brass', cssVar: '--on-brass' },
  { name: 'brass tint', cssVar: '--brass-tint' },
  { name: 'control border', cssVar: '--control' },
  { name: 'skeleton', cssVar: '--skeleton' },
  { name: 'ID card', cssVar: '--id-card' },
  { name: 'ID card edge', cssVar: '--id-card-edge' },
  { name: 'ID card photo', cssVar: '--id-card-photo' },
  { name: 'ID card name', cssVar: '--id-card-name' },
  { name: 'ID card text', cssVar: '--id-card-text' },
  { name: 'portrait backdrop', cssVar: '--portrait-backdrop' },
  { name: 'portrait face', cssVar: '--portrait-face' },
  { name: 'portrait body', cssVar: '--portrait-body' },
]

const SEMANTIC: { name: string; fg: string; bg: string }[] = [
  { name: 'Success', fg: '--success', bg: '--success-bg' },
  { name: 'Info', fg: '--info', bg: '--info-bg' },
  { name: 'Warning', fg: '--warning', bg: '--warning-bg' },
  { name: 'Danger', fg: '--danger', bg: '--danger-bg' },
  { name: 'Neutral', fg: '--neutral', bg: '--neutral-bg' },
]

const BANDS = ['--band-1', '--band-2', '--band-3', '--band-4']

function TokenSwatches() {
  return (
    <div className="grid grid-cols-8 gap-4">
      {TOKENS.map(({ name, cssVar }) => (
        <div key={cssVar} className="flex flex-col gap-1.5">
          <div className="h-14 rounded-lg border border-line" style={{ background: `var(${cssVar})` }} />
          <span className="text-table font-medium">{name}</span>
          <span className="font-mono text-tag text-ink-muted">{tokenValue(cssVar)}</span>
        </div>
      ))}
    </div>
  )
}

function SemanticCards() {
  return (
    <div className="grid grid-cols-5 gap-4">
      {SEMANTIC.map(({ name, fg, bg }) => (
        <div key={name} className={cn(CARD, 'overflow-hidden')}>
          <div
            className="flex h-11 items-center px-3.5 text-table font-semibold"
            style={{ background: `var(${bg})`, color: `var(${fg})` }}
          >
            {name}
          </div>
          <span className="block px-3.5 py-2.5 font-mono text-compact text-ink-muted">
            {tokenValue(fg)} on {tokenValue(bg)}
          </span>
        </div>
      ))}
    </div>
  )
}

function BandsRow() {
  return (
    <div className="flex items-center gap-4">
      <span className={cn(LABEL, 'w-35')}>Account card bands</span>
      <div className="flex gap-2">
        {BANDS.map((cssVar) => (
          <span key={cssVar} className="h-3 w-14 rounded-bar" style={{ background: `var(${cssVar})` }} />
        ))}
      </div>
      <span className="font-mono text-compact text-ink-muted">{BANDS.map(tokenValue).join(' · ')}</span>
      <span className="flex-1" />
      <span className={LABEL}>Compliance sidebar</span>
      <span className="h-6 w-14 rounded-md bg-compliance-sidebar" />
      <span className="font-mono text-compact text-ink-muted">{tokenValue('--compliance-sidebar')}</span>
    </div>
  )
}

export function ColourSection({ themeName }: { themeName: string }) {
  return (
    <Section n="02" title="Colour tokens" note={`${themeName} values. Colour carries meaning only.`}>
      <TokenSwatches />
      <SemanticCards />
      <BandsRow />
    </Section>
  )
}

const TYPE: { name: string; sample: ReactNode; spec: string }[] = [
  {
    name: 'Page title',
    sample: <span className="font-serif text-page font-semibold tracking-title">Payments</span>,
    spec: 'Fraunces 600 · 28/36',
  },
  {
    name: 'Greeting, success, big balance',
    sample: <span className="font-serif text-[36px] leading-11 font-semibold tracking-title">Hello, Andrew.</span>,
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
    sample: (
      <span className="text-body">
        Payments up to 10,000.00 GBP need one approval. Above that, two from different people.
      </span>
    ),
    spec: 'Geist 400 · 14/21',
  },
  {
    name: 'Table text, dense labels',
    sample: <span className="text-table">Northwind Traders Ltd · Invoice NW-2291 · 14/12/26 at 08:22</span>,
    spec: 'Geist 400 · 13/20',
  },
  {
    name: 'Small controls',
    sample: <span className="text-compact font-medium">Copy link</span>,
    spec: 'Geist 500 · 12.5',
  },
  {
    name: 'Tags, menu labels',
    sample: <span className="text-tag font-medium text-ink-muted">Your entities</span>,
    spec: 'Geist 500 · 11.5',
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
    sample: <span className="font-mono text-table">GB29 LDGR 4012 3456 7890 12 · LDGRGB2L · PAY-10482</span>,
    spec: 'Geist Mono 400 · 12–13',
  },
  {
    name: 'Amounts',
    sample: (
      <span className="text-[24px] font-semibold tabular-nums">
        1,245,987.50 <span className="text-body font-medium text-ink-muted">GBP</span>
        <span className="ms-6 text-success">+4,200.00</span>
        <span className="ms-6">{'\u2212'}1,111.11</span>
      </span>
    ),
    spec: 'tabular-nums · true minus U+2212',
  },
]

export function TypeSection() {
  return (
    <Section
      n="03"
      title="Typography"
      note="Fraunces only for headline moments. Geist for interface. Geist Mono for bank details and IDs. Tabular figures for every amount. Sentence case."
    >
      <div className={CARD}>
        {TYPE.map(({ name, sample, spec }) => (
          <div
            key={name}
            className="grid grid-cols-[220px_1fr_260px] items-center gap-4 border-b border-line p-4 last:border-b-0"
          >
            <span className={LABEL}>{name}</span>
            {sample}
            <span className="font-mono text-compact text-ink-muted">{spec}</span>
          </div>
        ))}
      </div>
    </Section>
  )
}
