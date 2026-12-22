/** The new year update: a welcome over the dashboard, then the guided tour. Each shows once in a browser. */
export const WELCOME_KEY = 'icpchue-welcome-2027';
export const TOUR_KEY = 'icpchue-dashboard-tour-2027';
/** The film that explains the arena, once in a browser. */
export const TRAILER_KEY = 'icpchue-arena-trailer';
export const SHOW_WELCOME = 'icpchue-welcome';
export const WELCOME_SEEN = 'icpchue-welcome-seen';
export const START_TOUR = 'icpchue-tour';
/** The welcome is news until the end of January 2027. After that a new member goes straight to the tour. */
const ENDS = Date.UTC(2027, 1, 1);

export function seen(key: string) {
    // With storage blocked it would come back on every page, so it counts as seen
    try { return localStorage.getItem(key) !== null; } catch { return true; }
}
export function markSeen(key: string) {
    try { localStorage.setItem(key, 'true'); } catch { /* storage is blocked */ }
    if (key === WELCOME_KEY) window.dispatchEvent(new Event(WELCOME_SEEN));
}
/**
 * Counts a member once, in view_logs, with the total in page_views:
 * update/2027 saw the welcome, recap/2026-opened and recap/2026-finished.
 */
export function countView(entityType: 'update' | 'recap', entityId: string) {
    const key = `icpchue-counted:${entityType}:${entityId}`;
    if (seen(key)) return;
    fetch('/api/views', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ entityType, entityId }) })
        .then((res) => { if (res.ok) markSeen(key); }).catch(() => { /* counted on the next visit */ });
}
/** Members who saw it before we counted: their browser remembers. */
export function countEarlierViews() {
    try {
        if (localStorage.getItem(WELCOME_KEY)) countView('update', '2027');
        if (Object.keys(localStorage).some((k) => k.startsWith('icpchue-recap-seen:2026:'))) { countView('recap', '2026-opened'); countView('recap', '2026-finished'); }
    } catch { /* storage is blocked */ }
}
/** The year in review has its own button for as long as the update is news. */
export const recapSeason = () => Date.now() < ENDS;
export const welcomeWaits = () => recapSeason() && !seen(WELCOME_KEY);
