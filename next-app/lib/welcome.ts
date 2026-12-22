/** The new year update: a welcome over the dashboard, then the guided tour. Each shows once in a browser. */
export const WELCOME_KEY = 'icpchue-welcome-2027';
export const TOUR_KEY = 'icpchue-dashboard-tour-2027';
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
/** The year in review has its own button for as long as the update is news. */
export const recapSeason = () => Date.now() < ENDS;
export const welcomeWaits = () => recapSeason() && !seen(WELCOME_KEY);
