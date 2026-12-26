import { createContext, use } from 'react'

/** Why a Can or Refused above said no: the outermost one's reason. Our buttons read it and disable themselves. */
export const Refusal = createContext<string | undefined>(undefined)

export const useRefusal = () => use(Refusal)
