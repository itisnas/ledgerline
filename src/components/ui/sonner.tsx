import { CircleCheck, CircleX, Info, Loader2, TriangleAlert } from 'lucide-react'
import { Toaster as Sonner } from 'sonner'
import { useDirection } from '@/components/ui/direction'
import { useResolvedTheme } from '@/lib/preferences'

// Toasts are overlays: they never move the page. Canvas board 0, section 10.
const Toaster = () => {
  const theme = useResolvedTheme()
  const dir = useDirection()
  return (
    <Sonner
      theme={theme}
      dir={dir}
      position={dir === 'rtl' ? 'bottom-left' : 'bottom-right'}
      icons={{
        success: <CircleCheck className="size-[18px] text-success" />,
        info: <Info className="size-[18px] text-info" />,
        warning: <TriangleAlert className="size-[18px] text-warning" />,
        error: <CircleX className="size-[18px] text-danger" />,
        loading: <Loader2 className="size-[18px] animate-spin text-ink-muted" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-[356px] items-start gap-2.5 rounded-[12px] border border-line bg-raised px-3.5 py-3 text-ink shadow-sheet',
          icon: 'mt-px shrink-0',
          content: 'flex flex-1 flex-col',
          title: 'text-table font-medium',
          description: 'text-caption text-ink-muted',
          actionButton:
            'ms-auto h-7 shrink-0 rounded-[7px] border border-line bg-surface px-2.5 text-[12.5px] font-medium text-ink hover:bg-paper',
          cancelButton: 'ms-auto h-7 shrink-0 rounded-[7px] px-2.5 text-[12.5px] font-medium text-ink-muted hover:bg-paper',
        },
      }}
    />
  )
}

export { Toaster }
