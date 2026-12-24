import { Link } from '@tanstack/react-router'
import { ArrowUpDown, ArrowUpRight, ChevronDown, Layers, Plus, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Entity } from '@/contract'
import { actionsHidden, whyNot } from '@/domain/banking/permissions'
import { Button } from '@/web/components/button'
import { buttonVariants, type Look } from '@/web/components/button-variants'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { WhyDisabled } from '@/web/components/why-disabled'

// A named subset of EntityAction: only these two start on a page of their own.
type StartedAction = 'start trades' | 'make payments'

type ActionProps = { action: StartedAction; entity: Entity; look: Look; children: ReactNode }

/** An action the role can't take: still in view, disabled, saying why. */
function Disallowed({ reason, look, children }: { reason: string; look: Look; children: ReactNode }) {
  return (
    <WhyDisabled reason={reason}>
      <Button variant={look.variant} size={look.size} disabled focusableWhenDisabled>
        {children}
      </Button>
    </WhyDisabled>
  )
}

const STARTS_AT: Record<StartedAction, '/entities/$entityId/trades/new' | '/entities/$entityId/payments/new'> = {
  'start trades': '/entities/$entityId/trades/new',
  'make payments': '/entities/$entityId/payments/new',
}

/**
 * A link to start a trade or a payment; for a role that can't, the same button disabled and saying why; for an
 * inactive entity, nothing.
 */
export function ActionLink({ action, entity, look, children }: ActionProps) {
  if (actionsHidden(entity)) return null

  const reason = whyNot(entity.role, action)
  if (reason)
    return (
      <Disallowed reason={reason} look={look}>
        {children}
      </Disallowed>
    )

  return (
    <Link to={STARTS_AT[action]} params={{ entityId: entity.id }} className={buttonVariants(look)}>
      {children}
    </Link>
  )
}

type PaymentKindItem = { title: string; caption: string; icon: LucideIcon }

function MenuEntry({ title, caption, icon: Icon }: PaymentKindItem) {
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

/** New payment ▾: a single payment, a bulk payment or an internal transfer (spec: entity dashboard). */
export function NewPaymentMenu({ entity }: { entity: Entity }) {
  if (actionsHidden(entity)) return null

  const params = { entityId: entity.id }
  const reason = whyNot(entity.role, 'make payments')
  if (reason) {
    return (
      <Disallowed reason={reason} look={{ variant: 'primary' }}>
        <NewPaymentLabel />
      </Disallowed>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: 'primary' })}>
        <NewPaymentLabel />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-65 p-1.5">
        <DropdownMenuItem className="min-h-12" render={<Link to="/entities/$entityId/payments/new" params={params} />}>
          <MenuEntry title="Single payment" caption="One payee, any currency" icon={ArrowUpRight} />
        </DropdownMenuItem>
        <DropdownMenuItem className="min-h-12" render={<Link to="/entities/$entityId/payments/bulk" params={params} />}>
          <MenuEntry title="Bulk payment" caption="Upload a CSV of many payments" icon={Layers} />
        </DropdownMenuItem>
        {/* ponytail: disabled until internal transfers arrive in slice 4.5. */}
        <DropdownMenuItem className="min-h-12" disabled>
          <MenuEntry title="Internal transfer" caption="Between your own accounts, instant" icon={ArrowUpDown} />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
