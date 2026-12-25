import { createContext, use, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// undefined: no ActionBarHost above, a bug. null: the host's slot hasn't mounted yet, normal on first render.
const ActionBarSlot = createContext<HTMLElement | null | undefined>(undefined)

/**
 * Holds the slot a page's action bar is drawn in: after `children` (the page and the disclaimer),
 * sticky at the bottom, across the whole main area (canvas section boards).
 */
export function ActionBarHost({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null)

  return (
    <ActionBarSlot value={slot}>
      {children}
      <div ref={setSlot} className="sticky bottom-0 z-4" />
    </ActionBarSlot>
  )
}

/**
 * A page's sticky bar of actions. It is drawn in the host's slot, not in the page, so it spans the
 * main area edge to edge however wide the window is. Outside main, it is a landmark of its own.
 */
export function ActionBar({ children }: { children: ReactNode }) {
  const slot = use(ActionBarSlot)

  if (slot === undefined) throw new Error('ActionBar needs an ActionBarHost above it')
  if (!slot) return null

  return createPortal(
    <section aria-label="Page actions" className="action-bar">
      {children}
    </section>,
    slot,
  )
}
