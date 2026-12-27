import { z } from 'zod'

/** How the address says the drawer is open for someone new. */
export const NEW_PERSON = 'new'

export const SectionSearch = z.object({
  /** Who the People section's drawer is open for: a person's id, or NEW_PERSON. Anyone else opens nothing. */
  person: z.string().optional().catch(undefined),
})

/** Who the address says the drawer is open for, if anyone, and how to change it. */
export interface OpenPersonProps {
  openPerson: string | undefined
  onOpenPerson: (person?: string) => void
}
