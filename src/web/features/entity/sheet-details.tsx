import type { ReactNode } from 'react'
import { CopyField } from '@/web/components/copy-field'

// What a side sheet's facts are made of, shared by a transaction's and a payment's.

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2.5">
      <h3 className="text-card-title font-semibold">{title}</h3>
      <dl className="grid grid-cols-[132px_1fr] gap-x-3 gap-y-2.5">{children}</dl>
    </section>
  )
}

export function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="min-w-0 wrap-break-word">{children}</dd>
    </>
  )
}

export function CopyDetail({ label, value }: { label: string; value: string }) {
  return (
    <Detail label={label}>
      <CopyField label={label} value={value} />
    </Detail>
  )
}
