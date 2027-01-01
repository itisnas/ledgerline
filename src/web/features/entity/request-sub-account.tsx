import { lazyRouteComponent } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useEffect } from 'react'
import type { Entity, RequestSubAccount as SubAccountAsked } from '@/contract'
import { Button } from '@/web/components/button'
import type { Look } from '@/web/components/button-variants'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { Panel } from '@/web/components/panel'
import { Skeleton } from '@/web/components/skeleton'
import { toast } from '@/web/lib/toast'
import { useToggle } from '@/web/lib/use-toggle'
import { useRequestSubAccount } from './api'
import { FieldSkeleton } from './field-skeleton'

// Apart from the dashboards, which wait for less without it: it brings the form code. Lazy as the transfer's form is.
const SubAccountForm = lazyRouteComponent(() => import('./sub-account-form'), 'SubAccountForm')

const loadForm = () => void SubAccountForm.preload?.()

/** The form's fields, its note and its buttons. It shows only when the dialog is opened before the form's code is here. */
function SubAccountSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3.5">
      <FieldSkeleton help />
      <FieldSkeleton />
      <FieldSkeleton help />
      <FieldSkeleton />
      <Skeleton className="h-15 rounded-card" />
      <Skeleton className="mt-1 h-8 w-48 self-end rounded-control" />
    </div>
  )
}

function RequestLabel() {
  return (
    <>
      <Plus aria-hidden="true" className="size-4" />
      New sub-account
    </>
  )
}

interface RequestSubAccountProps extends Pick<Look, 'variant' | 'size'> {
  parents: Entity[]
}

/**
 * "New sub-account" and its dialog: a parent, a name, a purpose and a currency, then a Pending row until compliance
 * decides (canvas GlobalDash). With no parent to offer, the same button, disabled; with one, it's already chosen.
 */
export function RequestSubAccount({ parents, variant, size }: RequestSubAccountProps) {
  const [open, dialog] = useToggle()
  const request = useRequestSubAccount()

  // Once the page has drawn, so the form is ready before anyone opens it.
  useEffect(loadForm, [])

  if (parents.length === 0) {
    return (
      <Button variant={variant} size={size} disabled>
        <RequestLabel />
      </Button>
    )
  }

  const send = (asked: SubAccountAsked) => {
    // The dialog takes a moment to fade out, when a second click would ask for another.
    if (!open) return

    request.mutate(asked, {
      onSuccess: (sent) => {
        dialog.off()
        toast.success(`${sent.name} requested`, {
          description: 'Compliance usually reviews it within one working day.',
        })
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={dialog.set}>
      <DialogTrigger render={<Button variant={variant} size={size} />}>
        <RequestLabel />
      </DialogTrigger>
      <DialogContent className="gap-3.5 overflow-y-auto p-5 sm:max-w-115">
        <DialogTitle className="pe-10">Request a sub-account</DialogTitle>
        <p className="text-table text-ink-muted">
          A child entity under one of your live entities, with its own accounts and IBANs. You can move money to it
          instantly.
        </p>
        <Panel
          className="overflow-visible rounded-none border-0 bg-transparent shadow-none"
          skeleton={<SubAccountSkeleton />}
          what="the form"
          onRetry={loadForm}
        >
          <SubAccountForm parents={parents} sending={request.isPending} onRequest={send} />
        </Panel>
      </DialogContent>
    </Dialog>
  )
}
