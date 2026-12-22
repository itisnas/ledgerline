import { Moon, Sun } from 'lucide-react'
import { IconTip } from '@/web/components/icon-tip'
import { Button } from '@/web/components/button'
import { setThemePreference, useResolvedTheme } from '@/web/lib/preferences'

/** The sun/moon button: flips between light and dark. */
export function ThemeToggle() {
  const theme = useResolvedTheme()
  const next = theme === 'dark' ? 'light' : 'dark'
  const label = `Switch to ${next} theme`

  return (
    <IconTip label={label}>
      <Button variant="ghost" size="icon" aria-label={label} onClick={() => setThemePreference(next)}>
        {theme === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
      </Button>
    </IconTip>
  )
}
