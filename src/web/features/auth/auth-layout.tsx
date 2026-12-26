import type { ReactNode } from 'react'
import { Logo } from '@/web/components/logo'
import { SiteFooter } from '@/web/components/site-footer'
import { ThemeToggle } from '@/web/components/theme-toggle'
import { TooltipProvider } from '@/web/components/tooltip'
import { useTabTitle } from '@/web/lib/tab-title'
import { useRouteMeta } from '@/web/features/shell'

/** Sign in and its follow-on steps: brand on the start half, the form on the end half. No shell. */
export function AuthLayout({ children }: { children: ReactNode }) {
  const { title } = useRouteMeta()
  useTabTitle(title ? [title] : undefined)

  return (
    <TooltipProvider delay={300}>
      <div className="grid min-h-screen grid-cols-2">
        <header className="flex flex-col justify-between bg-primary-fill p-10 text-on-primary">
          <Logo />
          <p className="font-serif text-display font-semibold tracking-[-0.02em]">Every line accounted for.</p>
        </header>
        <div className="flex flex-col bg-surface">
          <main
            id="content"
            tabIndex={-1}
            className="relative flex flex-1 items-center justify-center p-10 outline-none"
          >
            <div className="absolute inset-e-6 top-6">
              <ThemeToggle />
            </div>
            <div className="flex w-full max-w-90 flex-col gap-6">{children}</div>
          </main>
          <SiteFooter className="text-center" />
        </div>
      </div>
    </TooltipProvider>
  )
}
