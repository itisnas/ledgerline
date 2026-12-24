/** A count and its word, e.g. "1 sub-account", "2 items". */
export function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

/** The first word of a full name: "Sam" from "Sam Patel". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0]
}
