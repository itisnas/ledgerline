import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/invoices/new')({
  staticData: { title: 'New invoice', slice: '8.5' },
  component: ComingSoon,
})
