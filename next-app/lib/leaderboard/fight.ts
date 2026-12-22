/** The three fights. Both sides start with the same hearts, and every new problem you solve takes one from the other. */
export const FIGHTS = [
    { id: 'quick', name: 'Quick fight', hearts: 5, days: 7, time: '1 week', prize: 'sword', win: 'a sword for your wall' },
    { id: 'duel', name: 'Duel', hearts: 10, days: 7, time: '1 week', prize: 'shield', win: 'a shield for your wall' },
    { id: 'war', name: 'War', hearts: 25, days: 30, time: '1 month', prize: 'crown', win: 'the crown for your head' },
] as const;
export type FightKind = (typeof FIGHTS)[number];
export type Prize = FightKind['prize'];
export const kindOf = (hearts: number): FightKind => FIGHTS.find((f) => f.hearts === hearts) ?? FIGHTS[0];
export const terms = (hearts: number) => { const f = kindOf(hearts); return `${f.name}, ${f.hearts} hearts, ${f.time}`; };

/** A win brings its prize only when at least half of the other's hearts are gone, so nobody collects empty wins. */
export const earns = (solved: number, hearts: number) => solved * 2 >= hearts;

export interface Outcome {
    /** Solves of each side that count, up to the end. */
    solved: [number, number];
    /** Set once the fight is over. `winner` is the side, or null for a draw. */
    over?: { at: number; winner: 0 | 1 | null };
}

/** Judges a fight. `solves` are both sides' solve times since it started, oldest first, in milliseconds. */
export function judge(solves: [number[], number[]], hearts: number, endsAt: number, now: number): Outcome {
    const inTime = solves.map((times) => times.filter((at) => at < endsAt));
    const [a, b] = inTime.map((times) => times[hearts - 1] ?? Infinity);
    const at = Math.min(a, b);
    if (at < Infinity) return { solved: inTime.map((times) => Math.min(hearts, times.filter((t) => t <= at).length)) as [number, number], over: { at, winner: a === b ? null : a < b ? 0 : 1 } };
    const solved: [number, number] = [inTime[0].length, inTime[1].length];
    if (now < endsAt) return { solved };
    return { solved, over: { at: endsAt, winner: solved[0] === solved[1] ? null : solved[0] > solved[1] ? 0 : 1 } };
}
