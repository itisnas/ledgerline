import { useMutation } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { Pencil } from 'lucide-react'
import { useId, useState, type KeyboardEvent } from 'react'
import { endpoints, ENTITY_NAME_MAX, type Application } from '@/contract'
import { apiClient } from '@/web/api/client'
import { toastOnFailure } from '@/web/api/query-client'
import { mutationKeys } from '@/web/api/query-keys'
import { useStoreSavedApplication } from '../api'

/** Saves a Draft's new name. The breadcrumb and the tab take theirs from the page's loader, so it runs again. */
function useRename(id: string) {
  const storeSaved = useStoreSavedApplication()
  const router = useRouter()
  const mutationKey = mutationKeys.rename(id)

  return useMutation({
    mutationKey,
    // One at a time, so the last name typed is the one that stays.
    scope: { id: mutationKey.join() },
    mutationFn: (entityName: string) => apiClient.send(endpoints.updateApplication, { entityName }, { params: { id } }),
    onSuccess: (application) => {
      storeSaved(application)
      void router.invalidate()
    },
    meta: toastOnFailure('We couldn’t save the new name. Try again.'),
  })
}

/** After the keyboard closes the field, the name takes the focus back; after a click elsewhere, it doesn't. */
type NameState = 'shown' | 'editing' | 'shown, focused'

interface NameFieldProps {
  name: string
  onClose: (typed: string, next: NameState) => void
}

function NameField({ name, onClose }: NameFieldProps) {
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter also picks a suggestion while composing, e.g. Japanese; that isn't finishing the name.
    if (event.nativeEvent.isComposing) return

    if (event.key === 'Enter') {
      // The name takes the focus at once, and this same key press would click it and open the field again.
      event.preventDefault()
      onClose(event.currentTarget.value, 'shown, focused')
    }

    if (event.key === 'Escape') onClose(name, 'shown, focused')
  }

  // A textarea, as a long name wraps in it just as it does in the heading.
  return (
    <textarea
      aria-label="Entity name"
      autoFocus
      className="entity-name entity-name-field"
      defaultValue={name}
      maxLength={ENTITY_NAME_MAX}
      onBlur={(event) => onClose(event.currentTarget.value, 'shown')}
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={onKeyDown}
      rows={1}
    />
  )
}

/** A Draft's name, in its page's heading: click it to change it. Enter or clicking away saves, Escape doesn't. */
export function EntityName({ application }: { application: Application }) {
  const [state, setState] = useState<NameState>('shown')
  const rename = useRename(application.id)
  const hintId = useId()

  // The new name shows at once, and the old one comes back if it can't be saved.
  const name = rename.isPending ? rename.variables : application.entityName

  const close = (typed: string, next: NameState) => {
    if (typed.trim() && typed !== name) rename.mutate(typed)

    setState(next)
  }

  if (state === 'editing') return <NameField name={name} onClose={close} />

  return (
    <>
      <button
        type="button"
        aria-describedby={hintId}
        autoFocus={state === 'shown, focused'}
        className="entity-name group"
        onClick={() => setState('editing')}
      >
        {name}
        <Pencil aria-hidden="true" className="entity-name-pencil" />
      </button>
      <span id={hintId} hidden>
        Rename
      </span>
    </>
  )
}
