import type { ReactNode } from 'react'
import { Refused } from '@/web/components/access'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/web/components/alert-dialog'
import { Button } from '@/web/components/button'
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/web/components/dialog'
import { IconTip } from '@/web/components/icon-tip'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/web/components/sheet'
import { TextField } from '@/web/components/text-field'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/web/components/tooltip'
import { useToggle } from '@/web/lib/use-toggle'
import { cn } from '@/web/lib/utils'
import { CARD, LABEL, Section } from './shared'

function DialogDemo() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary" />}>Dialog</DialogTrigger>
      <DialogContent>
        <div className="card-header pe-14">
          <DialogTitle>Request information</DialogTitle>
        </div>
        <p className="px-5 py-4.5">560px: a header, a body that scrolls, and the actions on a rule.</p>
        <div className="sheet-footer">
          <DialogClose render={<Button variant="tertiary" />}>Cancel</DialogClose>
          <DialogClose render={<Button />}>Send request</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AlertDialogDemo() {
  const [open, dialog] = useToggle()

  return (
    <>
      <Button variant="secondary" onClick={dialog.on}>
        Alert dialog
      </Button>
      <AlertDialog open={open} onOpenChange={dialog.set}>
        <AlertDialogContent>
          <AlertDialogTitle>Submit Mu Trading’s application?</AlertDialogTitle>
          <AlertDialogDescription>
            440px: a question that needs an answer, so a click outside doesn’t close it.
          </AlertDialogDescription>
          <div className="mt-2 flex justify-end gap-2">
            <Button variant="secondary" onClick={dialog.off}>
              Cancel
            </Button>
            <Button onClick={dialog.off}>Submit</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

interface SheetDemoProps {
  title: string
  width: string
  action: string
  children: ReactNode
}

/** A sheet from the end edge, as the app draws one: its title, its body, then its actions on a rule. */
function SheetDemo({ title, width, action, children }: SheetDemoProps) {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" />}>{title}</SheetTrigger>
      <SheetContent className={cn('gap-0', width)}>
        <div className="border-b border-line py-4 ps-5 pe-14">
          <SheetTitle>{title}</SheetTitle>
        </div>
        <div className="flex flex-1 flex-col gap-3.5 overflow-auto p-5">{children}</div>
        <div className="sheet-footer">
          <SheetClose render={<Button variant="tertiary" />}>Close</SheetClose>
          <SheetClose render={<Button />}>{action}</SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/** From the start edge, with no close button in its corner: how the sidebar opens on a narrow window. */
function NavigationSheetDemo() {
  return (
    <Sheet>
      <SheetTrigger render={<Button variant="secondary" />}>Navigation sheet</SheetTrigger>
      <SheetContent side="left" showCloseButton={false} className="gap-3 bg-frame p-4 data-[side=left]:w-60">
        <SheetTitle>Navigation</SheetTitle>
        <p>240px, from the start edge.</p>
        <SheetClose render={<Button variant="secondary" />}>Close</SheetClose>
      </SheetContent>
    </Sheet>
  )
}

function TooltipDemos() {
  return (
    <TooltipProvider delay={300}>
      <IconTip label="New sub-account">
        <Button variant="secondary">Below</Button>
      </IconTip>
      <Tooltip>
        <TooltipTrigger render={<Button variant="secondary" />}>At the end</TooltipTrigger>
        <TooltipContent side="inline-end">Payments</TooltipContent>
      </Tooltip>
      <Refused reason="Your role (Viewer) can’t make payments.">
        <Button variant="secondary">Why it’s disabled</Button>
      </Refused>
    </TooltipProvider>
  )
}

function OverlayRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line py-3 first:border-t-0">
      <span className={cn(LABEL, 'w-60')}>{label}</span>
      {children}
    </div>
  )
}

export function OverlaySection() {
  return (
    <Section
      n="10"
      title="Overlays"
      note="Side sheet 440, drawer 480. Soft shadow in light; raised surface and border in dark. They never move the page."
    >
      <div className={cn(CARD, 'px-4 py-1')}>
        <OverlayRow label="Dialogs">
          <DialogDemo />
          <AlertDialogDemo />
        </OverlayRow>
        <OverlayRow label="Sheets">
          <SheetDemo title="Side sheet" width="data-[side=right]:w-110" action="Approve">
            <p>440px, from the end edge: one thing in detail.</p>
          </SheetDemo>
          <SheetDemo title="Drawer" width="data-[side=right]:w-120" action="Save payee">
            <p>480px: a short form.</p>
            <TextField label="Payee name" placeholder="Business or person" />
          </SheetDemo>
          <NavigationSheetDemo />
        </OverlayRow>
        <OverlayRow label="Tooltips · on hover and on focus">
          <TooltipDemos />
        </OverlayRow>
      </div>
    </Section>
  )
}
