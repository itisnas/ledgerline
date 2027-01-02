import type { Person } from '@/contract'

/** Someone's name as the signed-in user reads it: "Andrew Mensah (you)". */
export const nameFor = ({ id, name }: Person, userId: string) => (id === userId ? `${name} (you)` : name)
