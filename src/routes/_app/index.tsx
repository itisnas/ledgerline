import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/_app/')({
  staticData: { title: 'Dashboard', slice: '1.2' },
  component: ComingSoon,
})
