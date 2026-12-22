import { createFileRoute } from '@tanstack/react-router'
import { DesignSystemPage } from '@/web/features/design-system/design-system'

export const Route = createFileRoute('/design-system')({
  staticData: { title: 'Design system' },
  component: DesignSystemPage,
})
