import { Check, Copy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

/** Mono value with a copy icon that turns into a check for 1.5s. */
export function CopyField({ value, label, className }: { value: string; label: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1500)
    return () => clearTimeout(t)
  }, [copied])

  const Icon = copied ? Check : Copy
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <button
        type="button"
        aria-label={`Copy ${label}`}
        onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}
        className="group inline-flex items-center gap-1.5 rounded-sm"
      >
        <bdi dir="ltr" className="font-mono text-[12.5px] leading-[18px]">
          {value}
        </bdi>
        <Icon
          aria-hidden="true"
          className={cn('size-3.5', copied ? 'text-success' : 'text-ink-muted group-hover:text-ink')}
        />
      </button>
      <span aria-live="polite" className="text-caption font-medium text-success">
        {copied ? 'Copied' : ''}
      </span>
    </span>
  )
}
