import { ArrowLeftRight, ChevronDown, Ellipsis, Plus } from 'lucide-react'
import { use, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { CountBadge, RoleBadge, StatusBadge, Tag } from '@/components/badges'
import { CopyField } from '@/components/copy-field'
import { Logo, LogoMark } from '@/components/logo'
import { Flag, Money } from '@/components/money'
import { Panel, PanelEmpty, Skeleton } from '@/components/panel'
import { Button } from '@/components/ui/button'
import { CURRENCIES, type Currency } from '@/lib/money'
import { STATUS_TONES, type Status, type Tone } from '@/lib/status'
import { cn } from '@/lib/utils'
import {
  getThemePreference,
  setThemePreference,
  useResolvedTheme,
  type ThemePreference,
} from '@/lib/preferences'

// Matches canvas board 0 ("Design system").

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

const BUTTON_GRID = 'grid grid-cols-[140px_repeat(5,minmax(0,1fr))] items-center gap-4'

const BUTTONS: [variant: 'primary' | 'secondary' | 'tertiary' | 'destructive', name: string, text: string, busy: string][] = [
  ['primary', 'Primary', 'Submit for approval', 'Submitting…'],
  ['secondary', 'Secondary', 'Export CSV', 'Exporting…'],
  ['tertiary', 'Tertiary', 'View all', 'Loading…'],
  ['destructive', 'Destructive', 'Reject', 'Rejecting…'],
]

// ---------- Panels: each demo has content and a skeleton built to match it, row for row ----------

function StatContent() {
  return (
    <div className="flex flex-col gap-1.5 p-4">
      <span data-row="" className="text-caption font-medium text-ink-muted">
        Live entities
      </span>
      <span data-row="" className="text-[28px] leading-9 font-semibold tracking-[-0.01em] tabular-nums">
        6
      </span>
      <span data-row="" className="text-caption text-ink-muted">
        Including 1 sub-account
      </span>
    </div>
  )
}

function StatSkeleton() {
  return (
    <div className="flex flex-col gap-1.5 p-4">
      <span data-row="" className="flex h-4 items-center">
        <Skeleton className="h-3 w-[90px]" />
      </span>
      <span data-row="" className="flex h-9 items-center">
        <Skeleton className="h-7 w-10" />
      </span>
      <span data-row="" className="flex h-4 items-center">
        <Skeleton className="h-3 w-[140px]" />
      </span>
    </div>
  )
}

const RECENT: { id: string; payee: string; status: Status; amount: number; currency: Currency }[] = [
  { id: 'PAY-10482', payee: 'Northwind Traders Ltd', status: 'Awaiting approval', amount: 1250000, currency: 'GBP' },
  { id: 'PAY-10481', payee: 'Corvo Logistics GmbH', status: 'Approved', amount: 210000, currency: 'EUR' },
  { id: 'PAY-10473', payee: 'Bluefin Software Inc', status: 'Processing', amount: 475000, currency: 'USD' },
]

const LIST_ROW = 'flex h-11 items-center gap-3 border-b border-line px-4 last:border-b-0'

function RecentContent() {
  return (
    <div className="flex flex-col">
      {RECENT.map((p) => (
        <div key={p.id} data-row="" className={LIST_ROW}>
          <span className="flex-1 truncate text-table">{p.payee}</span>
          <StatusBadge status={p.status} />
          <Money amount={p.amount} currency={p.currency} className="min-w-[132px] justify-end text-table" />
        </div>
      ))}
    </div>
  )
}

function RecentSkeleton() {
  return (
    <div className="flex flex-col">
      {[100, 80, 60].map((w) => (
        <div key={w} data-row="" className={LIST_ROW}>
          <span className="flex-1">
            <Skeleton className="h-3.5" style={{ width: `${w}%` }} />
          </span>
          <Skeleton className="h-[22px] w-24 rounded-full" />
          <Skeleton className="h-3.5 w-[132px]" />
        </div>
      ))}
    </div>
  )
}

function RecentHeader() {
  return (
    <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-line px-4">
      <h3 className="text-card-title font-semibold">Recent payments</h3>
      <Button variant="tertiary">View all</Button>
    </div>
  )
}

const STAT_FRAME = 'h-[114px]'
const RECENT_FRAME = 'h-[186px]'

/** Suspends for `ms` the first time it renders for a given key. Demo only. */
const delays = new Map<string, Promise<void>>()
function Delayed({ id, ms, children }: { id: string; ms: number; children: ReactNode }) {
  if (!delays.has(id)) delays.set(id, new Promise((r) => setTimeout(r, ms)))
  use(delays.get(id)!)
  return children
}

function FailsUntilRetried({ attempt }: { attempt: number }): ReactNode {
  if (attempt === 0) throw new Error('Demo failure')
  return <StatContent />
}

function PanelSection() {
  const [run, setRun] = useState(0)
  const [attempt, setAttempt] = useState(0)
  // Whole-pixel widths, so the parity test compares boxes exactly.
  const pair = 'flex gap-4'
  return (
    <Section
      n="07"
      title="Panels"
      note="One frame per panel. The frame sets the size; loading, content, empty and error swap inside it. Skeletons match their content box for box."
    >
      <div className="grid grid-cols-[1fr_2fr] gap-4">
        <div className="flex flex-col gap-2">
          <span className={label}>Stat card · loading | loaded</span>
          <div className={pair} data-parity="stat">
            <Panel className={`${STAT_FRAME} w-[200px]`} skeleton={<StatSkeleton />} loading>
              <StatContent />
            </Panel>
            <Panel className={`${STAT_FRAME} w-[200px]`} skeleton={<StatSkeleton />}>
              <StatContent />
            </Panel>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className={label}>List panel · loading | loaded</span>
          <div className={pair} data-parity="recent">
            <Panel className={`${RECENT_FRAME} w-[420px]`} header={<RecentHeader />} skeleton={<RecentSkeleton />} loading>
              <RecentContent />
            </Panel>
            <Panel className={`${RECENT_FRAME} w-[420px]`} header={<RecentHeader />} skeleton={<RecentSkeleton />}>
              <RecentContent />
            </Panel>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_2fr] gap-4">
        <div className="flex flex-col gap-2">
          <span className={label}>Error, contained · Retry works</span>
          <Panel
            className={STAT_FRAME}
            skeleton={<StatSkeleton />}
            what="live entities"
            onRetry={() => setAttempt((a) => a + 1)}
          >
            <FailsUntilRetried attempt={attempt} />
          </Panel>
        </div>
        <div className="flex flex-col gap-2">
          <span className={label}>Empty, same frame</span>
          <Panel className="h-[340px]" header={<RecentHeader />} skeleton={<RecentSkeleton />}>
            <PanelEmpty title="No payments yet" action={<Button>New payment</Button>}>
              Payments you send from Theta Group will appear here.
            </PanelEmpty>
          </Panel>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <span className={label}>Live: data arrives at 150, 600 and 1,100ms. Skeletons hold at least 300ms, then fade in.</span>
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
        <div key={run} className="grid grid-cols-[1fr_1fr_2fr] gap-4">
          <Panel className={STAT_FRAME} skeleton={<StatSkeleton />}>
            <Delayed id={`${run}-a`} ms={150}>
              <StatContent />
            </Delayed>
          </Panel>
          <Panel className={STAT_FRAME} skeleton={<StatSkeleton />}>
            <Delayed id={`${run}-b`} ms={600}>
              <StatContent />
            </Delayed>
          </Panel>
          <Panel className={RECENT_FRAME} header={<RecentHeader />} skeleton={<RecentSkeleton />}>
            <Delayed id={`${run}-c`} ms={1100}>
              <RecentContent />
            </Delayed>
          </Panel>
        </div>
      </div>
    </Section>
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

      <Section
        n="04"
        title="Buttons"
        note="One primary action per view. Rhea sizes: small 28, default 32, large 36. Disabled at 45%. Focus ring 2px primary text, 2px offset."
      >
        <div className={`${card} px-4 py-2`}>
          <div className={`${BUTTON_GRID} py-2.5`}>
            <span />
            {['Default', 'Hover', 'Focus', 'Disabled', 'Loading'].map((s) => (
              <span key={s} className={label}>
                {s}
              </span>
            ))}
          </div>
          {BUTTONS.map(([variant, name, text, busy]) => (
            <div key={variant} className={`${BUTTON_GRID} border-t border-line py-3`}>
              <span className={label}>{name}</span>
              <div>
                <Button variant={variant}>{text}</Button>
              </div>
              <div>
                <Button variant={variant} data-demo-hover="">
                  {text}
                </Button>
              </div>
              <div>
                <Button variant={variant} data-demo-focus="">
                  {text}
                </Button>
              </div>
              <div>
                <Button variant={variant} disabled>
                  {text}
                </Button>
              </div>
              <div>
                <Button variant={variant} loading>
                  {busy}
                </Button>
              </div>
            </div>
          ))}
          <div className={`${BUTTON_GRID} border-t border-line py-3`}>
            <span className={label}>Sizes and icon</span>
            <div>
              <Button size="sm">Small 28</Button>
            </div>
            <div>
              <Button>Default 32</Button>
            </div>
            <div>
              <Button size="lg">Large 36</Button>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="icon" aria-label="More actions">
                <Ellipsis />
              </Button>
              <Button variant="secondary">
                <ArrowLeftRight />
                New trade
              </Button>
            </div>
            <div>
              <Button>
                <Plus />
                New payment
                <ChevronDown className="size-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section
        n="05"
        title="Status colours and badges"
        note="Every status uses exactly one colour, everywhere it appears. Status colour only on small badges and banners."
      >
        <div className={`${card} px-4 py-2`}>
          {(Object.keys(STATUS_TONES) as Tone[]).map((tone) => (
            <div key={tone} className="grid grid-cols-[120px_1fr] items-center gap-3 border-b border-line py-3 last:border-b-0">
              <span className={`${label} capitalize`}>{tone}</span>
              <div className="flex flex-wrap items-center gap-2">
                {STATUS_TONES[tone].map((s) => (
                  <StatusBadge key={s} status={s} />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`${label} me-2`}>Count · role · tag</span>
          <CountBadge count={4} />
          <CountBadge count={26} />
          <RoleBadge role="Administrator" />
          <RoleBadge role="Approver" />
          <RoleBadge role="Reviewer" />
          <RoleBadge role="Viewer" />
          <Tag>Sample</Tag>
          <Tag>5 currencies</Tag>
        </div>
      </Section>

      <Section n="06" title="Money and copy" note="Lucide icons at 18px. Flags and avatars carry a 1px line ring.">
        <div className="grid grid-cols-3 gap-4">
          <div className={`${card} flex flex-col gap-2.5 p-4`}>
            <span className={label}>Money</span>
            <Money amount={1250000} currency="GBP" />
            <Money amount={210000} currency="EUR" />
            <Money amount={1523800} currency="JPY" />
            <Money amount={420000} currency="USD" signed />
            <Money amount={-111111} currency="GBP" signed />
          </div>
          <div className={`${card} flex flex-col gap-2.5 p-4`}>
            <span className={label}>Flags (15 currencies)</span>
            <div className="grid grid-cols-5 gap-x-1 gap-y-2">
              {CURRENCIES.map((c) => (
                <span key={c} className="flex items-center gap-[5px] text-caption font-medium text-ink-muted">
                  <Flag currency={c} />
                  {c}
                </span>
              ))}
            </div>
          </div>
          <div className={`${card} flex flex-col gap-2.5 p-4`}>
            <span className={label}>CopyField</span>
            <CopyField label="IBAN" value="GB29 LDGR 4012 3456 7890 12" />
            <CopyField label="SWIFT/BIC" value="LDGRGB2L" />
            <span className="text-caption text-ink-muted">Click copies; the icon becomes a check for 1.5s.</span>
          </div>
        </div>
      </Section>

      <PanelSection />

      <Section n="08" title="Toasts" note="Overlays at the end edge; they never move the page. Announced politely.">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => toast.success('Payment approved', { description: 'PAY-10481 will be sent today.' })}>
            Success toast
          </Button>
          <Button variant="secondary" onClick={() => toast.info('Export started', { description: 'We’ll download it when it’s ready.' })}>
            Info toast
          </Button>
          <Button variant="secondary" onClick={() => toast.warning('Some services are running slowly')}>
            Warning toast
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast.error('Payment not submitted', {
                description: 'Nothing was sent. Try again.',
                action: { label: 'Retry', onClick: () => {} },
              })
            }
          >
            Error toast
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast('Payee deleted', { action: { label: 'Undo', onClick: () => {} } })}
          >
            Toast with Undo
          </Button>
        </div>
      </Section>

      <p className="text-caption text-ink-muted">All data is fictional.</p>
    </main>
  )
}
