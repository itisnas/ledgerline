import type { ReactNode } from 'react'
import { TooltipProvider } from '@/web/components/tooltip'
import { useRouteMeta } from '@/web/lib/route-meta'
import type { ShellEntity } from '@/web/lib/static-shell'
import { ActionBarHost } from './action-bar'
import { Sidebar } from './sidebar'
import { breadcrumbFor } from './breadcrumb'
import { TopBar } from './top-bar'
import { useSidebarRail } from './use-sidebar-rail'

export function AppShell({ entity, children }: { entity?: ShellEntity; children: ReactNode }) {
  const { rail, toggle } = useSidebarRail()
  const { title, trail, parent } = useRouteMeta()

  return (
    <TooltipProvider delay={300}>
      <div className="flex min-h-screen">
        <Sidebar entity={entity} rail={rail} onToggleRail={toggle} trail={trail} />
        <div className="relative flex min-w-0 flex-1 flex-col">
          <TopBar crumbs={breadcrumbFor(entity, title, trail, parent)} entity={entity} />
          <ActionBarHost>
            <main className="mx-auto flex w-full max-w-360 flex-1 flex-col gap-6 p-6">{children}</main>
            <footer className="px-6 pt-3 pb-4 text-caption text-ink-muted">Portfolio recreation. All data is fictional.</footer>
          </ActionBarHost>
        </div>
      </div>
    </TooltipProvider>
  )
}
