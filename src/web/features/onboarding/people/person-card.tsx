import { Link } from '@tanstack/react-router'
import { Ellipsis, Pencil, Trash2 } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { toast } from '@/web/lib/toast'
import { ID_CHECK_STATUS, type Application, type ApplicationPerson } from '@/contract'
import { canRemove, canSendIdCheck, type SendableStatus } from '@/domain/onboarding/id-checks'
import { personName } from '@/domain/onboarding/people'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@/web/components/alert-dialog'
import { Avatar } from '@/web/components/avatar'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { buttonVariants } from '@/web/components/button-variants'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/web/components/dropdown-menu'
import { formatFullDate, initialsOf } from '@/web/lib/format'
import { SECTIONS, sectionNumber } from '../section-list'
import { PersonDrawer } from './person-drawer'
import { useRemovePerson, useSendIdCheck } from '../api'
import { isStale } from '@/web/api/client'
import { useToggle } from '@/web/lib/use-toggle'
import { STATUS_LABEL } from '@/web/lib/status'
import { PERSON_ROLE_LABEL } from '@/web/lib/answer-labels'

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <span className="text-caption text-ink-muted">{label}</span>
      <span className="text-table tabular-nums">{children}</span>
    </div>
  )
}

/** The card's button for each check a link can be sent from. */
const SEND_LABEL: Record<SendableStatus, string> = {
  not_sent: 'Send ID check link',
  link_sent: 'Resend',
  failed: 'Send new link',
}

const IDENTITY = 'Verify your identity'

/**
 * Send or resend their link. You verify yourself in Section 5, so your card goes there instead, until you're verified.
 */
function CheckAction({ application, person }: { application: Application; person: ApplicationPerson }) {
  const { sendLink, sending } = useSendIdCheck(application.id, person.id)
  if (person.isYou && person.idCheck === ID_CHECK_STATUS.verified) return null

  if (person.isYou) {
    return (
      <Link
        to="/onboarding/$appId/$step"
        params={{ appId: application.id, step: SECTIONS[IDENTITY].step }}
        className={buttonVariants({ variant: 'secondary', size: 'sm' })}
      >
        Go to section {sectionNumber(IDENTITY)}
      </Link>
    )
  }

  if (!canSendIdCheck(person)) return null

  const label = SEND_LABEL[person.idCheck]

  return (
    <Button
      variant="secondary"
      size="sm"
      loading={sending}
      onClick={sendLink}
      aria-label={`${label} to ${personName(person)}`}
    >
      {label}
    </Button>
  )
}

interface RemoveDialogProps {
  application: Application
  person: ApplicationPerson
  open: boolean
  onClose: () => void
}

function RemoveDialog({ application, person, open, onClose }: RemoveDialogProps) {
  const remove = useRemovePerson(application.id, person)
  const name = personName(person)
  const confirm = () =>
    remove.mutate(undefined, {
      onError: (error) =>
        toast.error(
          isStale(error)
            ? `${name}’s details were changed somewhere else. Check them, then try again.`
            : `We couldn’t remove ${name}. Try again.`,
        ),
    })

  return (
    <AlertDialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <AlertDialogContent>
        <AlertDialogTitle>Remove {name}?</AlertDialogTitle>
        <AlertDialogDescription>They come off the application, and so does their ID check.</AlertDialogDescription>
        <div className="mt-2 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirm} loading={remove.isPending}>
            Remove
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}

interface PersonCardProps {
  application: Application
  person: ApplicationPerson
  /** Whether their drawer is open. */
  editing: boolean
  onEdit: () => void
  onClose: () => void
}

/** Edit, and Remove for anyone but you. */
function PersonMenu({ application, person, editing, onEdit, onClose }: PersonCardProps) {
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const [removing, removeDialog] = useToggle()
  const name = personName(person)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={menuButtonRef}
          aria-label={`More for ${name}`}
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        >
          <Ellipsis aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40 p-1.5">
          <DropdownMenuItem onClick={onEdit}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </DropdownMenuItem>
          {canRemove(person) && (
            <DropdownMenuItem onClick={removeDialog.on}>
              <Trash2 aria-hidden="true" className="size-4" />
              Remove
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Both always mounted, so once closed they can give focus back to the menu's button. */}
      <PersonDrawer
        application={application}
        person={person}
        open={editing}
        onClose={onClose}
        finalFocus={menuButtonRef}
      />
      <RemoveDialog application={application} person={person} open={removing} onClose={removeDialog.off} />
    </>
  )
}

/** One person on the People section: who they are, their share and where their ID check is (canvas OnbS4People). */
export function PersonCard(props: PersonCardProps) {
  const { application, person } = props
  const name = personName(person)
  const nameId = useId()

  return (
    <article aria-labelledby={nameId} className="card person-card">
      <div className="flex min-w-0 items-center gap-2.5">
        <Avatar initials={initialsOf(name)} tone={person.isYou ? 'primary' : 'neutral'} size="default" />
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-baseline gap-1">
            <h2 id={nameId} className="text-table font-semibold">
              {name}
            </h2>
            {person.isYou && <span className="text-caption text-ink-muted">(you)</span>}
          </div>
          <ul aria-label="Roles" className="flex flex-wrap gap-1">
            {person.roles.map((role) => (
              <li key={role} className="role-tag">
                {PERSON_ROLE_LABEL[role]}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <Detail label="Date of birth">{formatFullDate(person.dateOfBirth)}</Detail>
      <Detail label="Ownership">
        {person.ownership === undefined ? <span className="text-ink-muted">—</span> : `${person.ownership}%`}
      </Detail>
      <div className="flex flex-col items-start gap-0.5">
        <span className="text-caption text-ink-muted">ID check</span>
        <StatusBadge status={STATUS_LABEL[person.idCheck]} />
        {person.idCheckProblem && <span className="text-caption text-danger">{person.idCheckProblem}</span>}
      </div>
      <div className="flex items-center justify-end gap-1">
        <CheckAction application={application} person={person} />
        <PersonMenu {...props} />
      </div>
    </article>
  )
}
