import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/pages/placeholders'

export const Route = createFileRoute('/_app/onboarding/$appId/$step')({
  staticData: { title: 'Application section', slice: '2.2' },
  component: ComingSoon,
})
