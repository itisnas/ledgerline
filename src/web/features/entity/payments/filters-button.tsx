import { ListFilter } from 'lucide-react'
import { CountBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'

interface FiltersButtonProps {
  inUse: number
  open: boolean
  onToggle: () => void
}

/** Shows and hides the filters, counting those in use so a closed row can't narrow the table unseen. */
export function FiltersButton({ inUse, open, onToggle }: FiltersButtonProps) {
  return (
    <Button
      variant="secondary"
      size="sm"
      aria-expanded={open}
      aria-label={inUse ? `Filters, ${inUse} in use` : undefined}
      onClick={onToggle}
    >
      <ListFilter aria-hidden="true" className="size-3.5" />
      Filters
      {inUse > 0 && <CountBadge count={inUse} />}
    </Button>
  )
}
