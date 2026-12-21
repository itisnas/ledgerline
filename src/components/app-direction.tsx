import type { ReactNode } from 'react'
import { DirectionProvider } from '@/components/ui/direction'
import { useDirectionPreference } from '@/lib/preferences'

/** Base UI positions sheets and menus by direction, so it follows the preference live. */
export function AppDirection({ children }: { children: ReactNode }) {
  return <DirectionProvider direction={useDirectionPreference()}>{children}</DirectionProvider>
}
