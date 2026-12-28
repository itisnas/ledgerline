import { IsoDate } from '@/contract'

/** A day to filter by. A date field reads a year typed "26" as the year 26, which no payment or transaction has. */
export const FilterDay = IsoDate.refine((day) => day >= '2000-01-01')
