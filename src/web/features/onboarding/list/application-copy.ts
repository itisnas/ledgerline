import { sectionsComplete, type OpenApplication, type OpenStatus } from '@/domain/onboarding/applications'
import {
  APPLICATION_STATUS,
  ID_CHECK_STATUS,
  APPLICATION_SECTIONS,
  PERSON_ROLE,
  type ApplicationSummary,
  type PersonRole,
  type PersonSummary,
} from '@/contract'
import { personName } from '@/domain/onboarding/people'
import type { AvatarTone } from '@/web/components/avatar'
import { formatDate, initialsOf, plural } from '@/web/lib/format'
import { workingDaysSince } from '@/domain/compliance/working-days'
import { required } from '../required'
import { PERSON_ROLE_LABEL } from '@/web/lib/answer-labels'

/** How long compliance usually takes, from the spec's "usually within 2 working days". */
const USUAL_REVIEW_DAYS = 2

type StageState = 'done' | 'current' | 'next'
export type Stage = { label: string; caption: string; state: StageState }
type WaitingOn = { initials: string; tone: AvatarTone; who: string; detail: string }

export const dateOf = (iso: string | undefined, what: string) => formatDate(required(iso, what))

const draftDone = (a: ApplicationSummary): Stage => ({
  label: 'Draft',
  caption: `Finished ${dateOf(a.sectionsFinishedAt, 'finish date')}`,
  state: 'done',
})
const submittedDone = (a: ApplicationSummary): Stage => ({
  label: 'Submitted',
  caption: `On ${dateOf(a.submittedAt, 'submit date')}`,
  state: 'done',
})
const REVIEW_NEXT: Stage = { label: 'In review', caption: `Usually ${USUAL_REVIEW_DAYS} working days`, state: 'next' }
const APPROVED_NEXT: Stage = { label: 'Approved', caption: 'Accounts and IBANs issued', state: 'next' }

/** The four steps of the tracker, Draft to Approved, for each open status. */
const STAGES: Record<OpenStatus, (a: ApplicationSummary) => Stage[]> = {
  draft: (a) => [
    {
      label: 'Draft',
      caption: `${sectionsComplete(a)} of ${APPLICATION_SECTIONS} sections · started ${formatDate(a.startedAt)}`,
      state: 'current',
    },
    { label: 'Submitted', caption: `When all ${APPLICATION_SECTIONS} are done`, state: 'next' },
    REVIEW_NEXT,
    APPROVED_NEXT,
  ],
  submitted: (a) => [draftDone(a), { ...submittedDone(a), state: 'current' }, REVIEW_NEXT, APPROVED_NEXT],
  in_review: (a) => [
    draftDone(a),
    submittedDone(a),
    { label: 'In review', caption: `Since ${dateOf(a.reviewStartedAt, 'review date')}`, state: 'current' },
    APPROVED_NEXT,
  ],
  more_information_needed: (a) => [
    draftDone(a),
    submittedDone(a),
    {
      label: 'More information needed',
      caption: `Asked ${dateOf(a.infoRequestedAt, 'request date')}`,
      state: 'current',
    },
    { label: 'Approved', caption: 'After you resubmit', state: 'next' },
  ],
}

export const stagesOf = (application: OpenApplication) => STAGES[application.status](application)

/** "the item", "both items", "all 3 items". */
function theItems(count: number) {
  if (count === 1) return 'the item'
  if (count === 2) return 'both items'

  return `all ${count} items`
}

function waitingOnDraft(application: ApplicationSummary, you: string): WaitingOn {
  const left = `${plural(APPLICATION_SECTIONS - sectionsComplete(application), 'section')} to finish`
  const unopened = application.people.filter((person) => person.idCheck === ID_CHECK_STATUS.link_sent)
  if (unopened.length === 0) return { initials: you, tone: 'neutral', who: 'You', detail: `${left}.` }

  const names = unopened.map(personName).join(' and ')
  const notOpened =
    unopened.length === 1
      ? `${unopened[0].firstName} hasn’t opened the ID check link yet`
      : `${unopened.length} people haven’t opened their ID check links yet`

  return {
    initials: String(unopened.length + 1),
    tone: 'neutral',
    who: `You and ${names}`,
    detail: `${left}, and ${notOpened}.`,
  }
}

function waitingOnReview(application: ApplicationSummary): WaitingOn {
  const reviewer = required(application.reviewer, 'reviewer')
  const late = workingDaysSince(required(application.reviewStartedAt, 'review date')) > USUAL_REVIEW_DAYS
  const detail = `${reviewer} is reviewing it.${late ? ` This is taking longer than the usual ${USUAL_REVIEW_DAYS} working days.` : ''}`

  return { initials: initialsOf(reviewer), tone: 'compliance', who: 'Ledgerline compliance', detail }
}

/** Who has the next move, and what it is. `you` is the signed-in user's initial. */
export function waitingOnOf(application: OpenApplication, you: string): WaitingOn {
  const status = application.status
  if (status === APPLICATION_STATUS.draft) return waitingOnDraft(application, you)
  if (status === APPLICATION_STATUS.in_review) return waitingOnReview(application)

  if (status === APPLICATION_STATUS.submitted)
    return {
      initials: 'LL',
      tone: 'compliance',
      who: 'Ledgerline compliance',
      detail: 'It’s waiting for a reviewer to pick it up.',
    }
  const detail = `The review is paused until you send ${theItems(application.requests.length)} and resubmit.`

  return { initials: you, tone: 'warning', who: 'You', detail }
}

/** "ID checks · 1 of 4 verified", or "· all verified" once everyone is. */
export function idChecksHeading(people: PersonSummary[]) {
  if (people.length === 0) return 'ID checks'

  const verified = people.filter((person) => person.idCheck === ID_CHECK_STATUS.verified).length
  if (verified === people.length) return 'ID checks · all verified'

  return `ID checks · ${verified} of ${people.length} verified`
}

/** E.g. "Director · 25% owner". */
function rolesLine(person: PersonSummary) {
  const labelOf = (role: PersonRole) =>
    role === PERSON_ROLE.owner ? `${person.ownership}% owner` : PERSON_ROLE_LABEL[role]

  return person.roles.map(labelOf).join(' · ')
}

/**
 * The line under a person's name: their roles once verified, otherwise where their check is. You don't get a link: you
 * check yourself in Section 5.
 */
export function personCaption(person: PersonSummary) {
  if (person.isYou && person.idCheck === ID_CHECK_STATUS.failed)
    return 'Your check failed. Try again in Verify your identity.'

  const CAPTION: Record<PersonSummary['idCheck'], () => string> = {
    verified: () => rolesLine(person),
    link_sent: () => `Link sent ${dateOf(person.idCheckChangedAt, 'link date')} · not opened`,
    in_progress: () => `Started ${dateOf(person.idCheckChangedAt, 'check date')}`,
    not_sent: () => 'Add their details in People first',
    failed: () => 'The check failed. Send a new link.',
  }

  return CAPTION[person.idCheck]()
}
