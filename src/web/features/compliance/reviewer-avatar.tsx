import type { Person } from '@/contract'
import { Avatar } from '@/web/components/avatar'
import { initialsOf } from '@/web/lib/format'

/** A reviewer's initial, in primary when `you`, the signed-in user's id, is theirs (canvas `.avatar`, others `.avatar.alt`). */
export function ReviewerAvatar({ reviewer, you }: { reviewer: Person; you: string }) {
  return <Avatar initials={initialsOf(reviewer.name).charAt(0)} tone={reviewer.id === you ? 'primary' : 'neutral'} />
}
