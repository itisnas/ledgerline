import { Button } from '@/web/components/button'
import { toast } from '@/web/lib/toast'
import { Section } from './shared'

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
