import { useMemo, useState } from 'react'

type UseToggleControls = {
  on: () => void
  off: () => void
  toggle: () => void
  /** Follows a component that reports its own state, e.g. a dialog's `onOpenChange`. */
  set: (value: boolean) => void
}

/**
 * A boolean whose controls say what happens (`dialog.on`, `dialog.off`, `rows.toggle`) instead of a raw setter.
 * The controls keep one identity across renders, so they are honest props and effect deps.
 */
export function useToggle(initialValue = false): [boolean, UseToggleControls] {
  const [value, setValue] = useState(initialValue)

  // setValue never changes, so the controls are built once.
  const controls = useMemo(
    () => ({
      on: () => setValue(true),
      off: () => setValue(false),
      toggle: () => setValue((current) => !current),
      set: setValue,
    }),
    [],
  )

  return [value, controls]
}
