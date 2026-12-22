import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/pages/placeholders'

export const Route = createFileRoute('/_app/legal')({
  staticData: { title: 'Legal', slice: '8.6' },
  component: ComingSoon,
})
