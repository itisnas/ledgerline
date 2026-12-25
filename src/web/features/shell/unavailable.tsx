import { useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import { CircleX } from 'lucide-react'
import { useEffect } from 'react'
import { DemoControls } from '@/web/features/demo'
import { Logo } from '@/web/components/logo'
import { Button } from '@/web/components/button'
import { useTabTitle } from '@/web/lib/tab-title'

/**
 * Critical data (the session) failed, so there is no shell to show. Keeps retrying on its own,
 * and keeps Demo controls within reach so a presenter can bring the backend back.
 */
export function UnavailablePage({ reset }: ErrorComponentProps) {
  const router = useRouter()
  const retry = () => {
    reset()
    void router.invalidate()
  }
  useTabTitle(['Unavailable'])

  useEffect(() => {
    const id = setInterval(retry, 15_000)

    return () => clearInterval(id)
  })

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center justify-between border-b border-line bg-surface px-6">
        <Logo />
        <DemoControls />
      </header>
      <main className="grid flex-1 place-items-center p-6">
        <div role="alert" className="flex max-w-sm flex-col items-center gap-3 text-center">
          <CircleX aria-hidden="true" className="size-8 text-danger" />
          <h1 className="font-serif text-page font-semibold">We can’t reach Ledgerline right now</h1>
          <p className="text-ink-muted">Nothing has been lost. We’ll keep trying every 15 seconds.</p>
          <Button variant="primary" onClick={retry}>
            Retry now
          </Button>
        </div>
      </main>
    </div>
  )
}
