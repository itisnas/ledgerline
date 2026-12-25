import { createFileRoute } from '@tanstack/react-router'
import { ComingSoon } from '@/web/features/shell/placeholders'

export const Route = createFileRoute('/entities/$entityId/invoices/new')({
  staticData: { title: 'New invoice' },
  component: ComingSoon,
})
