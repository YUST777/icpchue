'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchWithCache } from '@/lib/cache/api-cache';

/** Your place on your own level's board. `solved` is your score there. `next` is how many more solves pass the person above, missing in first place. */
export interface MyRank { rank: number; of: number; solved: number; next?: number }

/** Undefined while loading, null when you are on no board. */
export function useMyRank(): MyRank | null | undefined {
    const { user } = useAuth();
    const [mine, setMine] = useState<MyRank | null>();
    useEffect(() => {
        if (!user) return;
        let gone = false;
        (async () => {
            // A student is ranked on their own level's board: Level 0 or Level 1
            for (const level of [0, 1]) {
                const { leaderboard } = await fetchWithCache<{ leaderboard?: { userId: number; solvedCount: number }[] }>(`/api/leaderboard/sheets?level=${level}`, { credentials: 'include' }, 300);
                const i = leaderboard?.findIndex((row) => row.userId === user.id) ?? -1;
                if (!leaderboard || i === -1) continue;
                return { rank: i + 1, of: leaderboard.length, solved: leaderboard[i].solvedCount, next: i ? leaderboard[i - 1].solvedCount - leaderboard[i].solvedCount + 1 : undefined };
            }
            return null;
        })()
            .catch(() => null)
            .then((found) => { if (!gone) setMine(found); });
        return () => { gone = true; };
    }, [user]);
    return mine;
}
