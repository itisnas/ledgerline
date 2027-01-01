import {
  HIT_VERDICT,
  SCREENING_LIST,
  type Application,
  type HitResolution,
  type Screening,
  type ScreeningHit,
  type ScreeningList,
} from '@/contract'
import { personName, rolesFor } from '../onboarding/people'
import { checksRefusal, type HeldCase } from './review'

/** In the canvas's order (CmpScreening). */
const LISTS: ScreeningList[] = [SCREENING_LIST.sanctions, SCREENING_LIST.adverse_media, SCREENING_LIST.pep]

/** The mock list entry's age gap and history, so every possible match reads as someone else on a closer look. */
const YEARS_OLDER = 18
const MATCHED_NATIONALITY = 'Ghanaian'
const MATCHED_POSITION = 'Former regional transport official'

/** The mock sanctions list's one entry, so a presenter can show a true match blocking approval (Omicron's director). */
const SANCTIONED = {
  name: 'Graham Whitlock',
  nationality: 'British',
  position: 'Director of a designated shipping company',
}

/** A Sanctions match on each person the mock list names, with their own year of birth so it reads as exact. */
function sanctionsHits(application: Application): ScreeningHit[] {
  return application.people
    .filter((person) => personName(person) === SANCTIONED.name)
    .map((person) => ({
      id: `${application.id}-sanctions-${person.id}`,
      list: SCREENING_LIST.sanctions,
      personId: person.id,
      similarity: 100,
      profile: { ...SANCTIONED, born: person.dateOfBirth.slice(0, 4) },
    }))
}

/**
 * Runs the (mock) lists over the company and its people. ponytail: the mock finds one possible PEP match, on the
 * first person in the business's lead role (a director, proprietor or partner), for every case (spec: one potential
 * match per application in review), and a Sanctions match on anyone its sanctions list names; real lists come with a
 * real provider.
 */
export function screened(application: Application, ranAt: string): Screening {
  const sanctions = sanctionsHits(application)
  const [leadRole] = rolesFor(application.entityType.business)
  const lead = application.people.find((person) => person.roles.includes(leadRole))
  if (!lead) return { ranAt, hits: sanctions }

  const pep: ScreeningHit = {
    id: `${application.id}-pep`,
    list: SCREENING_LIST.pep,
    personId: lead.id,
    similarity: 82,
    profile: {
      name: `${lead.firstName} K. ${lead.lastName}`,
      born: String(Number(lead.dateOfBirth.slice(0, 4)) - YEARS_OLDER),
      nationality: MATCHED_NATIONALITY,
      position: MATCHED_POSITION,
    },
  }

  return { ranAt, hits: [...sanctions, pep] }
}

const hitOn = (screening: Screening, list: ScreeningList, personId: string) =>
  screening.hits.some((hit) => hit.list === list && hit.personId === personId)

/** Each list, with who it found nothing on: the people without a hit there, then the company. */
export function clearResults(application: Application, screening: Screening) {
  const company = application.companyDetails.legalName ?? application.entityName

  return LISTS.map((list) => ({
    list,
    subjects: [...application.people.filter((person) => !hitOn(screening, list, person.id)).map(personName), company],
  }))
}

export function withResolution(screening: Screening, hitId: string, resolution: HitResolution): Screening {
  return { ...screening, hits: screening.hits.map((hit) => (hit.id === hitId ? { ...hit, resolution } : hit)) }
}

export const openHits = (screening: Screening | undefined) => screening?.hits.filter((hit) => !hit.resolution) ?? []

/** A hit the reviewer confirmed as the person on the list. */
export const isTrueMatch = (hit: ScreeningHit) => hit.resolution?.verdict === HIT_VERDICT.true_match

/** A true match on a sanctions list (spec: blocks approval). */
export const blocksApproval = (screening: Screening | undefined) =>
  screening?.hits.some((hit) => hit.list === SCREENING_LIST.sanctions && isTrueMatch(hit)) ?? false

/** Where screening stands, in a word or two (canvas CmpWorkspace, the sections list). */
export function screeningSummary(screening: Screening | undefined) {
  if (!screening) return 'Not run'
  if (screening.hits.some(isTrueMatch)) return 'True match'

  const open = openHits(screening).length
  if (open) return `${open} open`

  return screening.hits.length ? 'Resolved' : 'Clear'
}

export type HitRefusal = 'not yours' | 'decided' | 'resolved'

/** Only the reviewer who holds an open case resolves its hits, each once. */
export function hitRefusal(held: HeldCase, userId: string, hit: ScreeningHit): HitRefusal | undefined {
  const refusal = checksRefusal(held, userId)
  if (refusal) return refusal

  return hit.resolution ? 'resolved' : undefined
}
