import { Tabs as TabsPrimitive } from '@base-ui/react/tabs'
import type { ComponentProps } from 'react'
import { FOCUS_RING } from '@/web/components/focus-ring'
import {
  Tabs,
  TabsContent as ShadcnContent,
  TabsList as ShadcnList,
  TabsTrigger as ShadcnTrigger,
} from '@/web/components/ui/tabs'
import { cn } from '@/web/lib/utils'

export { Tabs }

/** What a tab shows. The keyboard stops on it after its tab, so it takes the focus ring. */
export function TabsContent({ className, ...props }: ComponentProps<typeof ShadcnContent>) {
  return <ShadcnContent className={cn(FOCUS_RING, className)} {...props} />
}

/** shadcn's line tabs in the board's look (canvas `.tabs`): a row on a hairline. */
export function TabsList({ className, ...props }: ComponentProps<typeof ShadcnList>) {
  return (
    <ShadcnList
      variant="line"
      className={cn(
        'w-full justify-start gap-1 rounded-none border-b border-line p-0 group-data-horizontal/tabs:h-auto',
        className,
      )}
      {...props}
    />
  )
}

/**
 * The board's 36px tab: muted, then ink with a primary underline on the hairline once it's the one shown (canvas
 * `.tab`).
 */
export function TabsTrigger({ className, ...props }: ComponentProps<typeof ShadcnTrigger>) {
  return (
    <ShadcnTrigger
      className={cn(
        'h-9 flex-none rounded-none px-2.5 text-table text-ink-muted hover:text-ink data-active:text-ink',
        'group-data-horizontal/tabs:after:-bottom-px after:bg-primary-text',
        FOCUS_RING,
        className,
      )}
      {...props}
    />
  )
}

/** The same tabs as a segmented control, for a few views of one thing (canvas `.seg`). */
export function SegmentTabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn('seg-track', className)} {...props} />
}

/** One view of a segmented control, raised once it's the one shown. */
export function SegmentTabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Tab>) {
  return <TabsPrimitive.Tab className={cn('seg-option', className)} {...props} />
}

/** A tab's count, in the primary tint on the tab that's shown (canvas `.tab .n`). */
export function TabCount({ count }: { count: number }) {
  return <span className="tab-count">{count}</span>
}
