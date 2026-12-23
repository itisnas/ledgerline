import { Search } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Input } from './input'
import { cn } from '@/web/lib/utils'

/** A search field as the boards draw it: the text field with a magnifier at its start. */
export function SearchInput({ className, ...props }: ComponentProps<typeof Input>) {
  return (
    <div className={cn('relative', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
      />
      <Input type="search" className="ps-8" {...props} />
    </div>
  )
}
