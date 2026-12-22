import type { ReactNode } from 'react'
import { Logo } from '@/web/components/logo'
import { ThemeToggle } from '@/web/components/theme-toggle'
import { TooltipProvider } from '@/web/components/tooltip'

/** Sign in and its follow-on steps: brand on the start half, the form on the end half. No shell. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delay={300}>
      <div className="grid min-h-screen grid-cols-2">
        <div className="flex flex-col justify-between bg-primary-fill p-10 text-on-primary">
          <Logo />
          <p className="font-serif text-display font-semibold tracking-[-0.02em]">Every line accounted for.</p>
        </div>
        <main className="relative flex items-center justify-center bg-surface p-10">
          <div className="absolute end-6 top-6">
            <ThemeToggle />
          </div>
          <div className="flex w-full max-w-[360px] flex-col gap-6">{children}</div>
        </main>
      </div>
    </TooltipProvider>
  )
}
