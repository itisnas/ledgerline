/** The first word of a full name: "Sam" from "Sam Patel". */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0]
}
