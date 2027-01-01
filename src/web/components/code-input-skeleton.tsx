import { times } from '@/web/lib/utils'
import { CODE_BOX, CODE_LENGTH } from './code-boxes'

/** A code field nobody can type in yet: its boxes, and a disabled field, without the library the real one brings. */
export function CodeInputSkeleton({ label }: { label: string }) {
  return (
    <div className="relative flex gap-2 opacity-45">
      <input aria-label={label} disabled className="sr-only" />
      {times(CODE_LENGTH).map((index) => (
        <span key={index} className={CODE_BOX} />
      ))}
    </div>
  )
}
