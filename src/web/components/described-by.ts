/** The ids a control is described by: its help, then its error while it has one. */
export function describedBy(id: string, help: string | undefined, error: string | undefined) {
  const ids = [help && `${id}-help`, error && `${id}-error`].filter(Boolean)

  return ids.length > 0 ? ids.join(' ') : undefined
}
