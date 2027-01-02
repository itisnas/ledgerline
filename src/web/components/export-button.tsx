import { Download } from 'lucide-react'
import { Button } from './button'
import type { Size } from './button-variants'

interface ExportButtonProps {
  /** Nothing to export, or nothing here yet. */
  disabled: boolean
  exporting: boolean
  onExport: () => void
  size?: Size
  /** As big as the icons beside it. */
  iconClass?: string
}

/** "Export CSV", which says so while it works. */
export function ExportButton({ disabled, exporting, onExport, size, iconClass = 'size-3.5' }: ExportButtonProps) {
  return (
    <Button
      variant="secondary"
      size={size}
      disabled={disabled}
      loading={exporting}
      // It keeps focus while it works, for whoever pressed it by keyboard.
      focusableWhenDisabled={exporting}
      onClick={onExport}
    >
      {exporting ? (
        'Exporting…'
      ) : (
        <>
          <Download aria-hidden="true" className={iconClass} />
          Export CSV
        </>
      )}
    </Button>
  )
}
