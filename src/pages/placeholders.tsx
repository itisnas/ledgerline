import { Link } from '@tanstack/react-router'
import { Logo } from '@/components/logo'
import { Panel, PanelEmpty } from '@/components/panel'
import { buttonVariants } from '@/components/ui/button'
import { useRouteMeta } from '@/lib/route-meta'

export function PageHeader({ title }: { title: string }) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-4">
      <h1 className="font-serif text-page font-semibold tracking-[-0.01em]">{title}</h1>
    </div>
  )
}

/** Every route that hasn't shipped yet: the real shell, the page title, and a note of the slice that builds it. */
export function ComingSoon() {
  const { title = '', slice } = useRouteMeta()
  return (
    <>
      <PageHeader title={title} />
      <Panel className="min-h-[360px]" skeleton={null}>
        <PanelEmpty title="Coming soon">
          {title} {slice ? `arrives in slice ${slice}.` : 'is on its way.'}
        </PanelEmpty>
      </Panel>
    </>
  )
}

/** Sign-in and the other access pages have no shell. */
export function AuthComingSoon() {
  const { title = '', slice } = useRouteMeta()
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <Logo />
        <h1 className="font-serif text-page font-semibold">{title}</h1>
        <p className="text-ink-muted">{slice ? `Arrives in slice ${slice}.` : 'Coming soon.'}</p>
        <Link to="/" className={buttonVariants({ variant: 'secondary' })}>
          Go to dashboard
        </Link>
      </div>
    </main>
  )
}

function StatusPage({ code, title, children }: { code: string; title: string; children: React.ReactNode }) {
  return (
    <Panel className="min-h-[420px]" skeleton={null}>
      <PanelEmpty
        title={title}
        action={
          <Link to="/" className={buttonVariants({ variant: 'primary' })}>
            Go to dashboard
          </Link>
        }
      >
        <span className="mb-1 block font-mono text-caption">{code}</span>
        {children}
      </PanelEmpty>
    </Panel>
  )
}

export function NotFoundPage() {
  return (
    <StatusPage code="404" title="We can’t find that page">
      The link may be old, or the page may have moved.
    </StatusPage>
  )
}

export function ForbiddenPage() {
  return (
    <StatusPage code="403" title="You don’t have access to this page">
      This area is for Ledgerline staff. Ask your administrator if you think you should have access.
    </StatusPage>
  )
}
