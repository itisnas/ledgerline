import { z } from 'zod'

export const Declaration = z
  .enum(['accurate', 'authorised', 'notPoliticallyExposed'])
  .describe('One of the three declarations the client confirms before submitting.')
export type Declaration = z.infer<typeof Declaration>

export const DeclarationsAnswers = z
  .object({
    accurate: z
      .boolean()
      .optional()
      .describe('The information is true and complete, and the client will say if anything changes.'),
    authorised: z
      .boolean()
      .optional()
      .describe('The user may open an account for the entity and accept the business terms for it.'),
    notPoliticallyExposed: z
      .boolean()
      .optional()
      .describe('Nobody named is a politically exposed person or under sanctions, except as declared.'),
  })
  .describe('Section 7, Declarations and review: the declarations confirmed so far.')
export type DeclarationsAnswers = z.infer<typeof DeclarationsAnswers>
