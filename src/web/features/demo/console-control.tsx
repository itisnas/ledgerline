import { Lock } from 'lucide-react'
import { Button } from '@/web/components/button'
import { ControlCard } from './control-card'
import { useSwitchSides } from './switch-sides'

/**
 * "Console": jump to the other side of the demo (spec and canvas: Demo controls). The controls close once there, and
 * stay open to try again if it fails.
 */
export function ConsoleControl({ onSwitch }: { onSwitch: () => void }) {
  const sides = useSwitchSides()
  if (!sides) return null

  const { label, switchSides, pending } = sides
  const switchAndClose = async () => {
    if (await switchSides()) onSwitch()
  }

  return (
    <ControlCard
      icon={Lock}
      title="Console"
      action={
        <Button variant="secondary" size="sm" loading={pending} onClick={() => void switchAndClose()}>
          {pending ? 'Switching…' : label}
        </Button>
      }
    />
  )
}
