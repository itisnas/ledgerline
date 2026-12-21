import { Logo } from '@/components/logo'

export function App() {
  return (
    <main className="flex flex-col items-start gap-3 p-12">
      <Logo />
      <h1 className="font-serif text-page font-semibold">Ledgerline</h1>
      <p className="text-ink-muted">Business banking, coming together slice by slice.</p>
      <a className="text-primary-text underline-offset-[3px] hover:underline" href={`${import.meta.env.BASE_URL}design-system`}>
        Design system
      </a>
    </main>
  )
}
