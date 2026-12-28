/** Runs of digits compared as numbers, and case ignored: "PAY-9" comes before "pay-10". */
const naturalText = new Intl.Collator('en-GB', { numeric: true, sensitivity: 'base' })

/** Numbers by value, anything else as text. */
export const compareNaturally = (a: unknown, b: unknown) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : naturalText.compare(String(a), String(b))
