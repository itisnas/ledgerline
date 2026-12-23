import type { TimeSpeed } from '@/contract'

/** How much faster than real time the backend's timers run (Demo controls' time speed). */
export const TIME_SCALE: Record<TimeSpeed, number> = { normal: 1, fast: 5 }
