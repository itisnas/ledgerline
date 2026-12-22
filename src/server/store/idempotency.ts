import { read, write, type StoredResponse } from './db'

/** The first answer given to a request with this Idempotency-Key, if it was seen before. */
export const rememberedAnswer = (key: string): StoredResponse | undefined => read().idempotency[key]

// ponytail: keys are kept forever; prune by age if the stored database grows past a few hundred KB.
export function rememberAnswer(key: string, answer: StoredResponse) {
  write((db) => {
    db.idempotency[key] = answer
  })
}
