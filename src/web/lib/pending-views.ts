/**
 * When a route's loading view (pendingComponent) shows, as the router's defaults (spec: skeleton timing).
 * - At 1ms, not 0: at 0 the router shows it even while a cached answer comes back, so every move between
 *   pages would flash it.
 * - Once shown, for at least 300ms, so a skeleton never flashes for a single frame.
 */
export const PENDING_VIEWS = { defaultPendingMs: 1, defaultPendingMinMs: 300 }
