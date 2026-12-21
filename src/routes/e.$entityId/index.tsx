import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/e/$entityId/')({
  staticData: { title: 'Dashboard', slice: '4.1' },
  component: ComingSoon,
})
