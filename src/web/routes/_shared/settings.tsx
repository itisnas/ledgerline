import { createFileRoute } from '@tanstack/react-router'
import { SettingsPage } from '@/web/features/settings/settings'

export const Route = createFileRoute('/_shared/settings')({
  staticData: { title: 'Settings' },
  component: SettingsPage,
})
