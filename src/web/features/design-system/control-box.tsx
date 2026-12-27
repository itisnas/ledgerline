import type { ReactNode } from 'react'
import { CARD } from './shared'

// Uncontrolled where the control allows it: nothing here is sent anywhere. Focus is forced with data attributes (see
// index.css), as the buttons' is.

export const BOX = `${CARD} flex flex-col gap-3 p-4`

interface BoxProps {
  title: string
  titleId?: string
  children: ReactNode
}

/** One control's box, under its name. */
export function Box({ title, titleId, children }: BoxProps) {
  return (
    <div className={BOX}>
      <span id={titleId} className="text-table font-medium">
        {title}
      </span>
      {children}
    </div>
  )
}
