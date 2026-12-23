/**
 * A value the application must have by its status, e.g. its submit date once submitted. Missing means the data is
 * wrong, so it throws.
 */
export function required<Value>(value: Value | undefined, what: string): Value {
  if (value === undefined) throw new Error(`Application has no ${what}`)

  return value
}
