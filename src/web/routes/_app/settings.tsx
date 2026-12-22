import { createFileRoute } from '@tanstack/react-router'
import { SettingsPage } from '@/web/pages/settings'

export const Route = createFileRoute('/_app/settings')({
  staticData: { title: 'Settings', slice: '0.7' },
  component: SettingsPage,
})
