import type { ReactNode } from 'react'
import type { OpenApplication } from '@/domain/onboarding/applications'
import { cn } from '@/web/lib/utils'

/** What every part of the card draws from. */
export interface CardProps {
  application: OpenApplication
}

interface ColumnProps {
  title: string
  children: ReactNode
  className?: string
}

export function Column({ title, children, className }: ColumnProps) {
  return (
    <div className={cn('flex flex-col gap-0.5 px-4.5 py-3.5', className)}>
      <span className="pb-1.5 text-caption font-medium text-ink-muted">{title}</span>
      {children}
    </div>
  )
}

interface RowProps {
  title: string
  detail: string
  children: ReactNode
}

export function Row({ title, detail, children }: RowProps) {
  return (
    <div className="flex items-start gap-2.5 border-t border-line py-2">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-table font-medium">{title}</span>
        <span className="text-caption text-ink-muted">{detail}</span>
      </div>
      {children}
    </div>
  )
}
