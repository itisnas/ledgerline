import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/_app/applications')({
  staticData: { title: 'Applications', slice: '1.6' },
  component: ComingSoon,
})
