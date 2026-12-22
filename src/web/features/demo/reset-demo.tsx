import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { apiClient } from '@/web/api/client'
import { Button } from '@/web/components/button'
import { endpoints } from '@/contract'

/** Reseed the mock database, then refetch everything and go to the global dashboard. */
function useResetDemo(onDone: () => void) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    mutationFn: () => apiClient.send(endpoints.resetDemo, undefined),
    onSuccess: async () => {
      // Drop every cached answer first, so the dashboard never shows data from before the reset.
      await queryClient.resetQueries()
      onDone()
      await navigate({ to: '/' })
    },
  })
}

type Step = 'idle' | 'confirming' | 'cancelled'

/**
 * “Reset demo data” asks once, in place, before it wipes every change.
 * Focus follows the swap, so keyboard users never land on <body>.
 */
export function ResetDemo({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState<Step>('idle')
  const reset = useResetDemo(onDone)

  if (step !== 'confirming') {
    return (
      <Button
        variant="secondary"
        size="sm"
        className="text-danger"
        autoFocus={step === 'cancelled'}
        onClick={() => setStep('confirming')}
      >
        Reset demo data
      </Button>
    )
  }

  return (
    <div role="group" aria-labelledby="reset-question" className="flex items-center gap-2">
      <span id="reset-question" className="text-table">
        Reset all demo data?
      </span>
      <Button variant="destructive" size="sm" loading={reset.isPending} onClick={() => reset.mutate()}>
        Reset
      </Button>
      {/* Cancel takes focus, so pressing Enter by habit can't wipe the data. */}
      <Button variant="secondary" size="sm" autoFocus onClick={() => setStep('cancelled')}>
        Cancel
      </Button>
    </div>
  )
}
