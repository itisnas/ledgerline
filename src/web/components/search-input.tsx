import { Search } from 'lucide-react'
import { useEffect, useRef, type ComponentProps } from 'react'
import { Input } from './input'
import { cn } from '@/web/lib/utils'

interface SearchInputProps extends ComponentProps<typeof Input> {
  value: string
}

/**
 * A search field as the boards draw it: the text field with a magnifier at its start.
 *
 * The field holds what is typed itself. A page that keeps its search in the address hears each letter a moment late,
 * and a controlled field would throw the caret to the end each time. A change from elsewhere, such as a link that
 * clears the search, still shows once focus has left the field.
 */
export function SearchInput({ className, value, ...props }: SearchInputProps) {
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (field.current && field.current !== document.activeElement) field.current.value = value
  }, [value])

  return (
    <div className={cn('relative', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute inset-s-2.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
      />
      <Input ref={field} type="search" className="ps-8" defaultValue={value} {...props} />
    </div>
  )
}
