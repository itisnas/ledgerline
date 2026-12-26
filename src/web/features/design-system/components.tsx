import { ArrowLeftRight, ChevronDown, Ellipsis, Plus } from 'lucide-react'
import { toast } from '@/web/lib/toast'
import { CountBadge, RoleBadge, StatusBadge, Tag } from '@/web/components/badges'
import { CopyField } from '@/web/components/copy-field'
import { CurrencyFlag, Money } from '@/web/components/money'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import { Currency } from '@/contract'
import { statusesWithTone, TONES } from '@/web/lib/status'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

const BUTTON_GRID = 'grid grid-cols-[140px_repeat(5,minmax(0,1fr))] items-center gap-4'
const BUTTON_STATES = ['Default', 'Hover', 'Focus', 'Disabled', 'Loading']

type ButtonDemo = {
  variant: 'primary' | 'secondary' | 'tertiary' | 'destructive'
  name: string
  text: string
  busyText: string
}

const BUTTONS: ButtonDemo[] = [
  { variant: 'primary', name: 'Primary', text: 'Submit for approval', busyText: 'Submitting…' },
  { variant: 'secondary', name: 'Secondary', text: 'Export CSV', busyText: 'Exporting…' },
  { variant: 'tertiary', name: 'Tertiary', text: 'View all', busyText: 'Loading…' },
  { variant: 'destructive', name: 'Destructive', text: 'Reject', busyText: 'Rejecting…' },
]

/** One variant in every state. Hover and focus are forced with data attributes (see index.css). */
function ButtonStateRow({ variant, name, text, busyText }: ButtonDemo) {
  return (
    <div className={cn(BUTTON_GRID, 'border-t border-line py-3')}>
      <span className={LABEL}>{name}</span>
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
          {busyText}
        </Button>
      </div>
    </div>
  )
}

function ButtonSizesRow() {
  return (
    <div className={cn(BUTTON_GRID, 'border-t border-line py-3')}>
      <span className={LABEL}>Sizes and icon</span>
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
  )
}

/** Each banner's tone, named by its class, with the action a banner of it might carry. */
const BANNER_BUTTONS = [
  { banner: 'brass-banner', name: 'Brass', action: 'Review' },
  { banner: 'warning-banner', name: 'Warning', action: 'Upload' },
  { banner: 'info-banner', name: 'Info', action: 'View' },
  { banner: 'danger-banner', name: 'Danger', action: 'Retry now' },
  { banner: 'neutral-banner', name: 'Neutral', action: 'Details' },
]

function BannerButtonsRow() {
  return (
    <div className="flex flex-col gap-2.5 border-t border-line py-3">
      <span className={LABEL}>On a banner: the banner’s tone, a step darker</span>
      <div className="grid grid-cols-5 gap-3">
        {BANNER_BUTTONS.map(({ banner, name, action }) => (
          <div key={banner} className={cn(banner, 'flex items-center gap-3')}>
            <span>{name}</span>
            <Button variant="banner" size="sm" className="ms-auto">
              {action}
            </Button>
          </div>
        ))}
      </div>
    </div>
  )
}

/** The skip link as it shows once focused; in the app it stays hidden until then. */
function SkipLinkRow() {
  return (
    <div className={cn(BUTTON_GRID, 'border-t border-line py-3')}>
      <span className={LABEL}>Skip link</span>
      <div>
        <span className={buttonVariants({ variant: 'secondary' })} data-demo-focus="">
          Skip to content
        </span>
      </div>
      <span className={cn(LABEL, 'col-span-4')}>
        The first Tab stop on every page in the shell. Hidden until focused, then drawn 12px in from the window’s top
        start corner, over the sidebar. Enter moves focus to the page’s content.
      </span>
    </div>
  )
}

export function ButtonSection() {
  return (
    <Section
      n="04"
      title="Buttons"
      note="One primary action per view. Rhea sizes: small 28, default 32, large 36. Disabled at 45%. Focus ring 2px primary text, 2px offset."
    >
      <div className={cn(CARD, 'px-4 py-2')}>
        <div className={cn(BUTTON_GRID, 'py-2.5')}>
          <span />
          {BUTTON_STATES.map((state) => (
            <span key={state} className={LABEL}>
              {state}
            </span>
          ))}
        </div>
        {BUTTONS.map((demo) => (
          <ButtonStateRow key={demo.variant} {...demo} />
        ))}
        <ButtonSizesRow />
        <BannerButtonsRow />
        <SkipLinkRow />
      </div>
    </Section>
  )
}

export function StatusSection() {
  return (
    <Section
      n="05"
      title="Status colours and badges"
      note="Every status uses exactly one colour, everywhere it appears. Status colour only on small badges and banners."
    >
      <div className={cn(CARD, 'px-4 py-2')}>
        {TONES.map((tone) => (
          <div
            key={tone}
            className="grid grid-cols-[120px_1fr] items-center gap-3 border-b border-line py-3 last:border-b-0"
          >
            <span className={cn(LABEL, 'capitalize')}>{tone}</span>
            <div className="flex flex-wrap items-center gap-2">
              {statusesWithTone(tone).map((status) => (
                <StatusBadge key={status} status={status} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className={cn(LABEL, 'me-2')}>Count · role · tag</span>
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
  )
}

export function MoneySection() {
  return (
    <Section n="07" title="Money and copy" note="Lucide icons at 18px. Flags and avatars carry a 1px line ring.">
      <div className="grid grid-cols-3 gap-4">
        <div className={cn(CARD, 'flex flex-col gap-2.5 p-4')}>
          <span className={LABEL}>Money</span>
          <Money amount={1250000} currency="GBP" />
          <Money amount={210000} currency="EUR" />
          <Money amount={1523800} currency="JPY" />
          <Money amount={420000} currency="USD" signed />
          <Money amount={-111111} currency="GBP" signed />
        </div>
        <div className={cn(CARD, 'flex flex-col gap-2.5 p-4')}>
          <span className={LABEL}>Flags (15 currencies)</span>
          <div className="grid grid-cols-5 gap-x-1 gap-y-2">
            {Currency.options.map((currency) => (
              <span key={currency} className="flex items-center gap-1.25 text-caption font-medium text-ink-muted">
                <CurrencyFlag currency={currency} />
                {currency}
              </span>
            ))}
          </div>
        </div>
        <div className={cn(CARD, 'flex flex-col gap-2.5 p-4')}>
          <span className={LABEL}>CopyField</span>
          <CopyField label="IBAN" value="GB29 LDGR 4012 3456 7890 12" />
          <CopyField label="SWIFT/BIC" value="LDGRGB2L" />
          <span className="text-caption text-ink-muted">Click copies; the icon becomes a check for 1.5s.</span>
        </div>
      </div>
    </Section>
  )
}

/** Toast actions do nothing on this page; they only show the layout. */
function noop() {}

const TOASTS: { label: string; show: () => void }[] = [
  {
    label: 'Success toast',
    show: () => toast.success('Payment approved', { description: 'PAY-10470 will be sent today.' }),
  },
  {
    label: 'Info toast',
    show: () => toast.info('Export started', { description: 'We’ll download it when it’s ready.' }),
  },
  { label: 'Warning toast', show: () => toast.warning('Some services are running slowly') },
  {
    label: 'Error toast',
    show: () =>
      toast.error('Payment not submitted', {
        description: 'Nothing was sent. Try again.',
        action: { label: 'Retry', onClick: noop },
      }),
  },
  { label: 'Toast with Undo', show: () => toast('Payee deleted', { action: { label: 'Undo', onClick: noop } }) },
]

export function ToastSection() {
  return (
    <Section n="12" title="Toasts" note="Overlays at the end edge; they never move the page. Announced politely.">
      <div className="flex flex-wrap gap-2">
        {TOASTS.map(({ label, show }) => (
          <Button key={label} variant="secondary" onClick={show}>
            {label}
          </Button>
        ))}
      </div>
    </Section>
  )
}
