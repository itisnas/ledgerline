import { read, write, type StoredResponse } from './db'

/** The first answer given to this key, if it was seen before. `idempotent()` says whose key it is, and for what. */
export const rememberedAnswer = (scopedKey: string): StoredResponse | undefined => read().idempotency[scopedKey]

// ponytail: keys are kept forever; prune by age if the stored database grows past a few hundred KB.
export function rememberAnswer(scopedKey: string, answer: StoredResponse) {
  write((db) => {
    db.idempotency[scopedKey] = answer
  })
}
