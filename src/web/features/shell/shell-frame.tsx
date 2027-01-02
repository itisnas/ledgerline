import { useRef, type MouseEvent, type ReactNode } from 'react'
import { ActionBarHost } from '@/web/components/action-bar'
import { buttonVariants } from '@/web/components/button-variants'
import { Sheet, SheetContent, SheetTitle } from '@/web/components/sheet'
import { SiteFooter } from '@/web/components/site-footer'
import { TooltipProvider } from '@/web/components/tooltip'
import { useTabTitle } from '@/web/lib/tab-title'
import { cn } from '@/web/lib/utils'
import type { Crumb } from './route-meta'
import type { Card } from './sidebar/entity-card'
import type { Trail } from './nav-items'
import { Sidebar, type SidebarProps } from './sidebar/sidebar'
import { useSidebar, type SidebarState } from './sidebar/use-sidebar'
import type { ShellEntity } from './static-shell'
import { tabTitlePartsOf } from './top-bar/crumbs'
import { TopBar } from './top-bar/top-bar'

/** The first Tab stop: past the sidebar and top bar's dozen or more, to the page itself. */
function SkipLink({ onSkip }: { onSkip: () => void }) {
  // Focus moves by hand: following the hash would add a history entry, so Back would take two presses.
  const skip = (event: MouseEvent) => {
    event.preventDefault()
    onSkip()
  }

  return (
    <a href="#content" onClick={skip} className={buttonVariants({ variant: 'secondary', className: 'skip-link' })}>
      Skip to content
    </a>
  )
}

interface ShellSidebarProps extends Omit<SidebarProps, 'rail' | 'onNavigate'> {
  sidebar: SidebarState
}

/** The sidebar where the window has room for it: beside the page, or in a sheet on a narrow one. */
function ShellSidebar({ sidebar, ...props }: ShellSidebarProps) {
  if (sidebar.mode !== 'sheet') return <Sidebar {...props} rail={sidebar.mode === 'rail'} />

  return (
    <Sheet open={sidebar.expanded} onOpenChange={sidebar.setSheet}>
      <SheetContent side="left" showCloseButton={false} className="bg-frame data-[side=left]:w-60">
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <Sidebar {...props} rail={false} onNavigate={() => sidebar.setSheet(false)} />
      </SheetContent>
    </Sheet>
  )
}

interface ShellProps {
  /** The Compliance console's shell: its own sidebar and an internal top bar. */
  inConsole?: boolean
  entity?: ShellEntity
  /** The entity's id on its own: while it loads, the address gives the id before its details arrive. */
  entityId?: string
  card?: Card
  crumbs: Crumb[]
  trail?: Trail
  fillsPanel?: boolean
  /**
   * The loading shell, which the real one replaces: its main area is marked busy, and the card, Demo and
   * avatar only show (with the signed-in name, once known), as anything opened in them would close.
   */
  loading?: { name?: string }
  children?: ReactNode
}

export function Shell({ inConsole, entity, entityId, card, crumbs, trail, fillsPanel, loading, children }: ShellProps) {
  const sidebar = useSidebar()
  const main = useRef<HTMLElement>(null)
  // The loading shell's crumbs are empty, so the tab keeps the last page's title until the next one is known.
  useTabTitle(loading ? undefined : tabTitlePartsOf(crumbs))

  return (
    <TooltipProvider delay={300}>
      <SkipLink onSkip={() => main.current?.focus()} />
      <div className="app-frame">
        <ShellSidebar
          sidebar={sidebar}
          inConsole={inConsole}
          entityId={entityId}
          card={card}
          still={loading !== undefined}
          trail={trail}
        />
        {/* With the sidebar collapsed, the page keeps its full width and its content and footer clear the floating rail
            (it sits below the top bar). A page that fills the panel clears it itself, by the sidebar mode named here. */}
        <div
          id="page"
          data-sidebar={sidebar.mode}
          className={cn('app-panel', sidebar.mode === 'rail' && !fillsPanel && '[&>:is(main,footer)]:ps-23')}
        >
          <TopBar inConsole={inConsole} crumbs={crumbs} entity={entity} still={loading} sidebar={sidebar} />
          <ActionBarHost>
            <main
              ref={main}
              id="content"
              tabIndex={-1}
              aria-busy={loading ? true : undefined}
              aria-label={loading ? 'Loading Ledgerline' : undefined}
              className={cn('flex w-full flex-1 flex-col outline-none', !fillsPanel && 'mx-auto max-w-360 gap-6 p-6')}
            >
              {children}
            </main>
            {!fillsPanel && <SiteFooter />}
          </ActionBarHost>
        </div>
      </div>
    </TooltipProvider>
  )
}
