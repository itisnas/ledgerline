import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/_app/onboarding/$appId/')({
  staticData: { title: 'Application', slice: '2.1' },
  component: ComingSoon,
})
