import { cn } from '@/web/lib/utils'

/** The line under every page, in the shell and on the sign-in pages (spec: legal). */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn('px-6 pt-3 pb-4 text-caption text-ink-muted', className)}>
      Portfolio recreation. All data is fictional.
    </footer>
  )
}
