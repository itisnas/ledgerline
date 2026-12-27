import { Link } from '@tanstack/react-router'
import { ArrowUpDown, ArrowUpRight, ChevronDown, Layers, Plus, type LucideIcon } from 'lucide-react'
import { useRef } from 'react'
import { useRefusal } from '@/web/components/refusal'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { useToggle } from '@/web/lib/use-toggle'
import { TransferDialog } from '../transfer/transfer-dialog'

interface MenuEntryProps {
  title: string
  caption: string
  icon: LucideIcon
}

function MenuEntry({ title, caption, icon: Icon }: MenuEntryProps) {
  return (
    <>
      <Icon aria-hidden="true" className="size-4" />
      <span className="flex flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-caption text-ink-muted">{caption}</span>
      </span>
    </>
  )
}

function NewPaymentLabel() {
  return (
    <>
      <Plus aria-hidden="true" className="size-4" />
      New payment
      <ChevronDown aria-hidden="true" className="size-3.5" />
    </>
  )
}

/**
 * New payment ▾: a single payment, a bulk payment or an internal transfer (spec: entity dashboard). Under a Can that
 * says no, a menu with nothing to choose is the same button, disabled.
 */
export function NewPaymentMenu({ entityId }: { entityId: string }) {
  const params = { entityId }
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const [transferring, transferDialog] = useToggle()
  const refused = useRefusal()

  if (refused) {
    return (
      <Button variant="primary">
        <NewPaymentLabel />
      </Button>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger ref={menuButtonRef} className={buttonVariants({ variant: 'primary' })}>
          <NewPaymentLabel />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-65 p-1.5">
          <DropdownMenuItem
            className="min-h-12"
            render={<Link to="/entities/$entityId/payments/new" params={params} />}
          >
            <MenuEntry title="Single payment" caption="One payee, any currency" icon={ArrowUpRight} />
          </DropdownMenuItem>
          <DropdownMenuItem
            className="min-h-12"
            render={<Link to="/entities/$entityId/payments/bulk" params={params} />}
          >
            <MenuEntry title="Bulk payment" caption="Upload a CSV of many payments" icon={Layers} />
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-12" onClick={transferDialog.on}>
            <MenuEntry title="Internal transfer" caption="Between your own accounts, instant" icon={ArrowUpDown} />
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TransferDialog
        entityId={entityId}
        open={transferring}
        onOpenChange={transferDialog.set}
        finalFocus={menuButtonRef}
      />
    </>
  )
}
