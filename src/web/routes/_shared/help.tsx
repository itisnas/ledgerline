import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/_shared/help')({
  staticData: { title: 'Help & Support' },
  component: ComingSoon,
})
