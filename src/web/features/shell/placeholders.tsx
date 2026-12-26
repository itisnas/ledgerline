import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { UserKind } from '@/contract'
import { HOME, meQuery } from '@/web/api/session'
import { Panel, PanelEmpty } from '@/web/components/panel'
import { buttonVariants } from '@/web/components/button-variants'
import { PageHeader } from '@/web/components/page-header'
import { useRouteMeta } from './route-meta'

/** Every route that hasn't shipped yet: the real shell, the page title, and a note that it's on its way. */
export function ComingSoon() {
  const { title = '' } = useRouteMeta()

  return (
    <>
      <PageHeader title={title} />
      <Panel className="min-h-90" skeleton={null}>
        <PanelEmpty title="Coming soon">We’re still building this page.</PanelEmpty>
      </Panel>
    </>
  )
}

/** What each kind of user's home page is called. */
const HOME_NAME: Record<UserKind, string> = { client: 'dashboard', compliance: 'overview' }

function StatusPage({ code, title, children }: { code: string; title: string; children: React.ReactNode }) {
  const { data: me } = useQuery(meQuery())
  const kind = me?.kind ?? 'client'

  return (
    <Panel className="min-h-105" skeleton={null}>
      <PanelEmpty
        title={title}
        heading="h1"
        action={
          <Link to={HOME[kind]} className={buttonVariants({ variant: 'primary' })}>
            Back to {HOME_NAME[kind]}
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
