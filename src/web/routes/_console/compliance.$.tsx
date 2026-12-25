import { createFileRoute } from '@tanstack/react-router'
import { NotFoundPage } from '@/web/features/shell/placeholders'

// Inside the console, so staff see a 404 in their own shell and clients the 403.
export const Route = createFileRoute('/_console/compliance/$')({
  staticData: { title: 'Page not found' },
  component: NotFoundPage,
})
