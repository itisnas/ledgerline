import { useState } from 'react'
import { getThemePreference, setThemePreference, type ThemePreference } from '@/lib/preferences'
import { cn } from '@/lib/utils'

/** Light · Dark · System segmented control. */
export function ThemeSwitch({ className }: { className?: string }) {
  const [pref, setPref] = useState<ThemePreference>(getThemePreference)
  return (
    <div role="radiogroup" aria-label="Theme" className={cn('inline-flex gap-0.5 rounded-[9px] bg-neutral-bg p-0.5', className)}>
      {(['light', 'dark', 'system'] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="radio"
          aria-checked={pref === t}
          onClick={() => {
            setThemePreference(t)
            setPref(t)
          }}
          className="h-[26px] flex-1 rounded-[7px] px-2.5 text-[12.5px] font-medium text-ink-muted capitalize aria-checked:bg-surface aria-checked:text-ink aria-checked:shadow-[0_1px_2px_rgb(21_23_28/0.08)]"
        >
          {t}
        </button>
      ))}
    </div>
  )
}
