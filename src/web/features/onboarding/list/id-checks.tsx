import { ID_CHECK_STATUS, type PersonSummary } from '@/contract'
import { personName } from '@/domain/onboarding/people'
import { Avatar } from '@/web/components/avatar'
import { StatusBadge } from '@/web/components/badges'
import { Button } from '@/web/components/button'
import { initialsOf } from '@/web/lib/format'
import { STATUS_LABEL } from '@/web/lib/status'
import { useSendIdCheck } from '../api'
import type { CardProps } from './card-columns'
import { idChecksHeading, personCaption } from './application-copy'
import { Column } from './card-columns'

interface PersonProps {
  appId: string
  person: PersonSummary
}

function ResendButton({ appId, person }: PersonProps) {
  const { sendLink, sending } = useSendIdCheck(appId, person.id)

  return (
    <Button
      variant="tertiary"
      size="sm"
      className="h-6"
      aria-label={`Resend ID check link to ${personName(person)}`}
      loading={sending}
      onClick={sendLink}
    >
      Resend
    </Button>
  )
}

function PersonRow({ appId, person }: PersonProps) {
  const name = personName(person)

  return (
    <div className="flex items-center gap-2 border-t border-line py-1.5">
      <Avatar initials={initialsOf(name)} tone={person.isYou ? 'primary' : 'neutral'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-table font-medium">{person.isYou ? `${name} (you)` : name}</span>
        <span className="text-caption text-ink-muted">{personCaption(person)}</span>
      </div>
      {person.idCheck === ID_CHECK_STATUS.link_sent && <ResendButton appId={appId} person={person} />}
      <StatusBadge status={STATUS_LABEL[person.idCheck]} />
    </div>
  )
}

export function IdChecks({ application }: CardProps) {
  const { id, people } = application
  const allVerified = people.length > 0 && people.every((person) => person.idCheck === ID_CHECK_STATUS.verified)

  return (
    <Column title={idChecksHeading(people)}>
      {people.map((person) => (
        <PersonRow key={person.id} appId={id} person={person} />
      ))}
      {allVerified && (
        <p className="border-t border-line pt-1.5 text-caption text-ink-muted">
          Everyone named in the application has been verified.
        </p>
      )}
      {people.length === 0 && (
        <p className="border-t border-line pt-1.5 text-caption text-ink-muted">
          Add your directors and owners in People.
        </p>
      )}
    </Column>
  )
}
