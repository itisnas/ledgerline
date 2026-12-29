import type { Person } from '@/contract'

/** A count and its word, e.g. "1 sub-account", "2 items". */
export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** The first word of a full name: "Sam" from "Sam Patel". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0]
}

/** Someone as a record of what they did names them, without the rest of their account. */
export const personOf = ({ id, name }: Person): Person => ({ id, name })
