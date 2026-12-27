import type { QueryClient } from '@tanstack/react-query'

// Apart from optimistic-collection.ts, which brings in TanStack DB: every page needs this, few make optimistic writes.

/** How to empty each collection's failed rows, by the client whose cached answers they belong beside. */
const forgetters = new WeakMap<QueryClient, (() => void)[]>()

export function onForgetFailedWrites(queryClient: QueryClient, forget: () => void) {
  forgetters.set(queryClient, [...(forgetters.get(queryClient) ?? []), forget])
}

/** The session ended or the demo was reset: failed rows go with the rest of what the user was shown. */
export function forgetFailedWrites(queryClient: QueryClient) {
  forgetters.get(queryClient)?.forEach((forget) => forget())
}
