import { Plus } from 'lucide-react'
import { Button } from '@/web/components/button'
import { useStartApplication } from '@/web/lib/use-start-application'

/** "+ New entity": starts a Draft and opens its overview. */
export function NewEntityButton({ variant }: { variant: 'primary' | 'secondary' }) {
  const start = useStartApplication()

  return (
    <Button variant={variant} onClick={() => start.mutate()} loading={start.isPending}>
      {!start.isPending && <Plus aria-hidden="true" className="size-4" />}
      {start.isPending ? 'Starting…' : 'New entity'}
    </Button>
  )
}
