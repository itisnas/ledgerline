import { Avatar } from '@/web/components/avatar'
import { initialsOf } from '@/web/lib/format'

/** A reviewer's initial, in primary when it's you (canvas `.avatar`, others `.avatar.alt`). */
export function ReviewerAvatar({ reviewer, you }: { reviewer: string; you: string }) {
  return <Avatar initials={initialsOf(reviewer).charAt(0)} tone={reviewer === you ? 'primary' : 'neutral'} />
}
