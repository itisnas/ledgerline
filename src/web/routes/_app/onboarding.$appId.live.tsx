import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/_app/onboarding/$appId/live')({
  staticData: { title: 'You’re live', slice: '3.8' },
  component: ComingSoon,
})
