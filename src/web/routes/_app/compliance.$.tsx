import { createFileRoute } from '@tanstack/react-router'
import { ForbiddenPage } from '@/web/pages/placeholders'

export const Route = createFileRoute('/_app/compliance/$')({
  staticData: { title: 'Compliance' },
  component: ForbiddenPage,
})
