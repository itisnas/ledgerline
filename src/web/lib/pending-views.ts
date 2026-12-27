/** A loading view, once shown, stays at least this long, so it never flashes for a single frame. None in tests (src/test/setup.ts). */
export const MIN_PENDING_MS = 300

/**
 * When a route's loading view (pendingComponent) shows, as the router's defaults (spec: skeleton timing). At 1ms, not
 * 0: at 0 the router shows it even while a cached answer comes back, so every move between pages would flash it.
 */
export const PENDING_VIEWS = { defaultPendingMs: 1, defaultPendingMinMs: MIN_PENDING_MS }
