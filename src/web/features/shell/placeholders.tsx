import { Link, useRouteContext } from '@tanstack/react-router'
import type { UserKind } from '@/contract'
import { HOME } from '@/web/api/session'
import { Panel } from '@/web/components/panel'
import { PanelEmpty } from '@/web/components/panel-empty'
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

/** Whose page this is drawn for: the same side as the shell around it. */
function useSide(): UserKind {
  const { side = 'client' } = useRouteContext({ from: '__root__' })

  return side
}

/** What each kind of user's home page is called. */
const HOME_NAME: Record<UserKind, string> = { client: 'dashboard', compliance: 'overview' }

interface StatusPageProps {
  code: string
  title: string
  children: React.ReactNode
}

function StatusPage({ code, title, children }: StatusPageProps) {
  const side = useSide()

  return (
    <Panel className="min-h-105" skeleton={null}>
      <PanelEmpty
        title={title}
        heading="h1"
        action={
          <Link to={HOME[side]} className={buttonVariants({ variant: 'primary' })}>
            Back to {HOME_NAME[side]}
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

/** Whose page it is, for each kind of user it turns away. */
const FORBIDDEN_REASON: Record<UserKind, string> = {
  client: 'This area is for Ledgerline staff. Ask your administrator if you think you should have access.',
  compliance: 'This page is for clients. Review their applications in the console.',
}

export function ForbiddenPage() {
  const side = useSide()

  return (
    <StatusPage code="403" title="You don’t have access to this page">
      {FORBIDDEN_REASON[side]}
    </StatusPage>
  )
}
