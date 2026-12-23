import type { Application, HitResolution, Screening, ScreeningHit, ScreeningList } from '@/contract'
import { personName } from '../onboarding/people'
import { checksRefusal } from './review'

/** In the canvas's order (CmpScreening). */
const LISTS: ScreeningList[] = ['Sanctions', 'Adverse media', 'PEP']

/** The mock list entry's age gap and history, so every possible match reads as someone else on a closer look. */
const YEARS_OLDER = 18
const MATCHED_NATIONALITY = 'Ghanaian'
const MATCHED_POSITION = 'Former regional transport official'

/**
 * Runs the (mock) lists over the company and its people. ponytail: the mock finds one possible PEP match, on the
 * first director, for every case (spec: one potential match per application in review); real lists come with a
 * real provider.
 */
export function screened(application: Application, ranAt: string): Screening {
  const director = application.people.find((person) => person.roles.includes('Director'))
  if (!director) return { ranAt, hits: [] }

  const hit: ScreeningHit = {
    id: `${application.id}-pep`,
    list: 'PEP',
    personId: director.id,
    similarity: 82,
    profile: {
      name: `${director.firstName} K. ${director.lastName}`,
      born: String(Number(director.dateOfBirth.slice(0, 4)) - YEARS_OLDER),
      nationality: MATCHED_NATIONALITY,
      position: MATCHED_POSITION,
    },
  }

  return { ranAt, hits: [hit] }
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
export const isTrueMatch = (hit: ScreeningHit) => hit.resolution?.verdict === 'True match'

/** A true match on a sanctions list (spec: blocks approval). */
export const blocksApproval = (screening: Screening | undefined) =>
  screening?.hits.some((hit) => hit.list === 'Sanctions' && isTrueMatch(hit)) ?? false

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
export function hitRefusal(application: Application, reviewer: string, hit: ScreeningHit): HitRefusal | undefined {
  const refusal = checksRefusal(application, reviewer)
  if (refusal) return refusal

  return hit.resolution ? 'resolved' : undefined
}
