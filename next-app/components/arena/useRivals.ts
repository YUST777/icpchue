import { useEffect, useState } from 'react';
import { fetchWithCache } from '@/lib/cache/api-cache';

export interface Rival { id: number; name: string; solved: number; /** Next to your own solves: 1 is easier, 2 about your level, 3 harder. */ level: 1 | 2 | 3 }

/** Everyone on your own board, the ones closest to you first. Undefined while loading, null when it did not load. */
export function useRivals(userId?: number) {
    const [rivals, setRivals] = useState<Rival[] | null>();
    useEffect(() => {
        if (!userId) return;
        let gone = false;
        const board = async (level: number) => (await fetchWithCache<{ leaderboard?: { userId: number; username: string; solvedCount: number }[] }>(`/api/leaderboard/sheets?level=${level}`, { credentials: 'include' }, 300)).leaderboard ?? [];
        const isMe = (r: { userId: number }) => Number(r.userId) === Number(userId);
        (async () => {
            const first = await board(0);
            // A member of an ECPC team is only on Level 1
            const second = first.some(isMe) ? [] : await board(1);
            const own = second.some(isMe) ? second : first, mine = own.find(isMe)?.solvedCount ?? 0, near = Math.max(5, mine * 0.25);
            const list = own.filter((r) => !isMe(r)).map((r) => ({ id: Number(r.userId), name: r.username, solved: r.solvedCount, level: r.solvedCount > mine + near ? 3 as const : r.solvedCount < mine - near ? 1 as const : 2 as const }));
            if (!gone) setRivals(list.sort((a, b) => Math.abs(a.solved - mine) - Math.abs(b.solved - mine)));
        })().catch(() => { if (!gone) setRivals(null); });
        return () => { gone = true; };
    }, [userId]);
    return rivals;
}
