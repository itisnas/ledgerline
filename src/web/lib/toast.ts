// oxlint-disable-next-line no-restricted-imports -- this is the wrapper
import { toast as sonner } from 'sonner'

type ToastOptions = { description?: string; action?: { label: string; onClick: () => void } }

type ShowToast = (message: string, options?: ToastOptions) => void

/** A toast with no icon when called; one per tone; and `dismiss`, which clears them all. */
type Toast = ShowToast & {
  success: ShowToast
  info: ShowToast
  warning: ShowToast
  error: ShowToast
  dismiss: () => void
}

/** How the app shows a toast, through an interface of our own, so only this file and Toaster know the library. */
export const toast: Toast = sonner
