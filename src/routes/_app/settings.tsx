import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/_app/settings')({
  staticData: { title: 'Settings', slice: '0.7' },
  component: ComingSoon,
})
